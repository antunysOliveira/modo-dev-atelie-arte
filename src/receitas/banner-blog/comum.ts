import { readFile } from 'node:fs/promises'
import { z } from 'zod'
import type { Paleta, Tamanho, Tema } from '../../nucleo/contratos.ts'
import { ErroPedido } from '../../nucleo/erros.ts'
import {
  ajustarTexto,
  el,
  medir,
  type Estilo,
  type No,
  type TextoAjustado,
} from '../../renderizadores/html/index.ts'

export const MARGEM = 72
/** Largura da coluna de texto nos templates com arte à direita. */
export const COLUNA = 560
/** Em uma miniatura de 300 px de largura, 52 px viram 13 px. */
const TITULO_MINIMO = 52
const ENTRELINHA_TITULO = 1.1
const ENTRELINHA_SUBTITULO = 1.3
const ALTURA_MARCA = 64
const FONTE_MARCA = 30
const VAO_MARCA = 16

export interface ContextoTemplate<Dados> {
  dados: Dados
  tema: Tema
  cores: Paleta
  tamanho: Tamanho
}

type ContextoMarca = Pick<ContextoTemplate<unknown>, 'tema' | 'cores'>

// Caracteres que as fontes do repositório sabem desenhar.
const CARACTERES = /^[\u0020-\u007E\u00A0-\u00FF–—‘’“”•…€]*$/u

export const texto = (maximo: number) =>
  z
    .string()
    .normalize('NFC')
    .trim()
    .min(1, 'não pode ficar vazio.')
    .max(maximo, `passa do limite de ${maximo} caracteres.`)
    .regex(CARACTERES, 'tem caractere que a fonte não desenha, como emoji.')

export const camposComuns = (variacaoPadrao: 'escura' | 'clara') => ({
  titulo: texto(45),
  subtitulo: texto(80).optional(),
  variacao: z.enum(['escura', 'clara']).default(variacaoPadrao),
})

export function naoCabe(campo: string, dica: string): never {
  throw new ErroPedido([{ campo: `dados.${campo}`, motivo: `não cabe no espaço do template. ${dica}` }])
}

export async function ajustarTitulo(
  titulo: string,
  tema: Tema,
  area: { largura: number; altura: number; maximo: number },
): Promise<TextoAjustado> {
  const ajustado = await ajustarTexto(titulo, {
    ...area,
    fonte: tema.fontes.titulo,
    minimo: TITULO_MINIMO,
    entrelinha: ENTRELINHA_TITULO,
  })
  return ajustado ?? naoCabe('titulo', 'Encurte o texto ou troque as palavras mais longas.')
}

export function blocoTitulo(
  { tamanho, linhas }: TextoAjustado,
  { tema, cores }: ContextoMarca,
  desenharLinha: (linha: string) => No = linhaDeTexto,
): No {
  const { titulo } = tema.fontes
  return el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      fontFamily: titulo.familia,
      fontWeight: titulo.peso,
      fontSize: tamanho,
      lineHeight: ENTRELINHA_TITULO,
      color: cores.texto,
    },
    linhas.map((linha) => desenharLinha(linha)),
  )
}

/** Uma linha que nunca quebra; as quebras já foram decididas. */
export function linhaDeTexto(partes: string | No[]): No {
  return el('div', { display: 'flex', whiteSpace: 'pre' }, partes)
}

/** Fundo do banner, com a margem já descontada da área útil. */
export function moldura({ cores }: ContextoMarca, estilo: Estilo, filhos: No[]): No {
  return el(
    'div',
    {
      display: 'flex',
      position: 'relative',
      justifyContent: 'space-between',
      width: '100%',
      height: '100%',
      boxSizing: 'border-box',
      padding: MARGEM,
      backgroundColor: cores.fundo,
      ...estilo,
    },
    filhos,
  )
}

/** Título e subtítulo no alto, marca no pé: a metade esquerda dos templates com arte. */
export async function colunaDeTexto(
  ctx: ContextoTemplate<{ titulo: string; subtitulo?: string | undefined }>,
): Promise<No> {
  const { dados, tema, tamanho } = ctx
  const altura = tamanho.altura - MARGEM * 2
  const vaoSubtitulo = 24
  const blocos: No[] = []
  let alturaTitulo = altura - ALTURA_MARCA - 40

  if (dados.subtitulo) {
    const ajustado = await ajustarSubtitulo(dados.subtitulo, tema, COLUNA, 3)
    alturaTitulo -= ajustado.linhas.length * ajustado.tamanho * ENTRELINHA_SUBTITULO + vaoSubtitulo
    blocos.push(blocoSubtitulo(ajustado, ctx))
  }
  const titulo = await ajustarTitulo(dados.titulo, tema, {
    largura: COLUNA,
    altura: alturaTitulo,
    maximo: 104,
  })
  blocos.unshift(blocoTitulo(titulo, ctx))

  return el(
    'div',
    { display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: COLUNA, height: altura },
    [
      el('div', { display: 'flex', flexDirection: 'column', gap: vaoSubtitulo }, blocos),
      await marca(ctx),
    ],
  )
}

/** Subtítulo à esquerda e marca à direita, no pé do banner. */
export async function rodape(
  subtitulo: string | undefined,
  ctx: ContextoMarca & { tamanho: Tamanho },
): Promise<No> {
  const filhos: No[] = []
  if (subtitulo) {
    const livre = ctx.tamanho.largura - MARGEM * 2 - (await larguraDaMarca(ctx.tema)) - 48
    filhos.push(blocoSubtitulo(await ajustarSubtitulo(subtitulo, ctx.tema, livre, 2), ctx))
  }
  filhos.push(await marca(ctx))
  return el(
    'div',
    {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-end',
      minHeight: ALTURA_MARCA,
    },
    filhos,
  )
}

async function ajustarSubtitulo(
  subtitulo: string,
  tema: Tema,
  largura: number,
  maxLinhas: number,
): Promise<TextoAjustado> {
  const minimo = 26
  const ajustado = await ajustarTexto(subtitulo, {
    fonte: tema.fontes.corpo,
    largura,
    altura: Math.ceil(maxLinhas * minimo * ENTRELINHA_SUBTITULO),
    maximo: 32,
    minimo,
    entrelinha: ENTRELINHA_SUBTITULO,
  })
  return ajustado ?? naoCabe('subtitulo', 'Encurte o texto.')
}

function blocoSubtitulo({ tamanho, linhas }: TextoAjustado, { tema, cores }: ContextoMarca): No {
  const { corpo } = tema.fontes
  return el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      fontFamily: corpo.familia,
      fontWeight: corpo.peso,
      fontSize: tamanho,
      lineHeight: ENTRELINHA_SUBTITULO,
      color: cores.textoSuave,
    },
    linhas.map((linha) => linhaDeTexto(linha)),
  )
}

async function larguraDaMarca(tema: Tema): Promise<number> {
  const nome = (await medir(tema.nome, tema.fontes.titulo)) * FONTE_MARCA
  return nome + (tema.logo ? ALTURA_MARCA + VAO_MARCA : 0)
}

async function marca({ tema, cores }: ContextoMarca): Promise<No> {
  const { logo, nome, fontes } = tema
  const filhos: No[] = []
  if (logo) {
    const src = `data:image/png;base64,${(await readFile(logo.arquivo)).toString('base64')}`
    const lado = { width: ALTURA_MARCA, height: ALTURA_MARCA }
    filhos.push(
      el(
        'div',
        {
          display: 'flex',
          ...lado,
          ...(logo.placa && { borderRadius: 14, overflow: 'hidden', backgroundColor: logo.placa }),
        },
        el('img', lado, undefined, { src, ...lado }),
      ),
    )
  }
  filhos.push(
    el(
      'div',
      {
        display: 'flex',
        whiteSpace: 'pre',
        fontFamily: fontes.titulo.familia,
        fontWeight: fontes.titulo.peso,
        fontSize: FONTE_MARCA,
        color: cores.texto,
      },
      nome,
    ),
  )
  return el('div', { display: 'flex', alignItems: 'center', gap: VAO_MARCA, height: ALTURA_MARCA }, filhos)
}
