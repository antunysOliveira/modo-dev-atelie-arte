import { z } from 'zod'
import type { Arquivo, ReceitaQualquer, Tema } from './contratos.ts'
import { ErroPedido, type Problema } from './erros.ts'

const pedidoSchema = z.strictObject({
  receita: z.string(),
  tema: z.string().optional(),
  tamanho: z.strictObject({
    largura: z.int().positive(),
    altura: z.int().positive(),
  }),
  dados: z.unknown(),
})

const { localeError } = z.locales.pt()

const mensagem: z.core.$ZodErrorMap = (issue) =>
  issue.code === 'invalid_type' && issue.input === undefined ? 'é obrigatório.' : localeError(issue)

export interface Motor {
  gerar(pedido: unknown): Promise<Arquivo>
}

export function criarMotor(config: {
  receitas: readonly ReceitaQualquer[]
  temas?: readonly Tema[]
}): Motor {
  const receitas = indexar('receita', config.receitas)
  const temas = indexar('tema', config.temas ?? [])

  return {
    async gerar(entrada) {
      const pedido = validar(pedidoSchema, entrada)
      const receita = buscar(receitas, pedido.receita, 'receita')

      const { largura, altura } = pedido.tamanho
      const tamanho = receita.tamanhos.find((t) => t.largura === largura && t.altura === altura)
      if (!tamanho) {
        const aceitos = receita.tamanhos.map((t) => `${t.largura}x${t.altura}`).join(', ')
        falhar('tamanho', `${largura}x${altura} não é aceito por "${receita.id}". Aceitos: ${aceitos}.`)
      }

      if (receita.usaTema) {
        if (pedido.tema === undefined) falhar('tema', `é obrigatório na receita "${receita.id}".`)
        const tema = buscar(temas, pedido.tema, 'tema')
        const dados = validar(receita.schema, pedido.dados, 'dados')
        return receita.renderizador.renderizar(await receita.montar({ dados, tamanho, tema }), tamanho)
      }

      if (pedido.tema !== undefined) falhar('tema', `a receita "${receita.id}" não usa tema. Remova o campo.`)
      const dados = validar(receita.schema, pedido.dados, 'dados')
      return receita.renderizador.renderizar(await receita.montar({ dados, tamanho }), tamanho)
    },
  }
}

function falhar(campo: string, motivo: string): never {
  throw new ErroPedido([{ campo, motivo }])
}

function indexar<T extends { id: string }>(tipo: string, itens: readonly T[]): Map<string, T> {
  const mapa = new Map<string, T>()
  for (const item of itens) {
    if (mapa.has(item.id)) throw new Error(`Há mais de um(a) ${tipo} com o id "${item.id}".`)
    mapa.set(item.id, item)
  }
  return mapa
}

function buscar<T>(mapa: Map<string, T>, id: string, campo: string): T {
  const item = mapa.get(id)
  if (!item) falhar(campo, `"${id}" não existe. Disponíveis: ${[...mapa.keys()].join(', ') || 'nenhum'}.`)
  return item
}

function validar<T>(schema: z.ZodType<T>, valor: unknown, prefixo = ''): T {
  const resultado = schema.safeParse(valor, { error: mensagem })
  if (resultado.success) return resultado.data

  const problemas: Problema[] = resultado.error.issues.flatMap((issue) => {
    const base = [prefixo, ...issue.path.map(String)].filter(Boolean)
    if (issue.code === 'unrecognized_keys') {
      return issue.keys.map((chave) => ({
        campo: [...base, chave].join('.'),
        motivo: 'campo desconhecido.',
      }))
    }
    return [{ campo: base.join('.') || 'pedido', motivo: issue.message }]
  })
  throw new ErroPedido(problemas)
}
