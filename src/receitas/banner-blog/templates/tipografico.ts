import { z } from 'zod'
import { el, type No } from '../../../renderizadores/html/index.ts'
import {
  ajustarTitulo,
  camposComuns,
  type ContextoTemplate,
  ENTRELINHA_TITULO,
  ESPACAMENTO_TITULO,
  MARGEM,
  rodape,
  texto,
} from '../comum.ts'

export const schemaTipografico = z
  .strictObject({
    template: z.literal('tipografico'),
    ...camposComuns,
    destaque: texto(45).regex(/^\S+$/, 'precisa ser uma palavra só.'),
  })
  .refine((d) => posicaoDaPalavra(d.titulo, d.destaque) >= 0, {
    path: ['destaque'],
    error: 'precisa ser uma palavra inteira do título, escrita do mesmo jeito.',
  })

type Dados = z.output<typeof schemaTipografico>

const ALTURA_TITULO = 370

/** Só texto: título grande, com uma palavra na cor de destaque. */
export async function desenharTipografico(ctx: ContextoTemplate<Dados>): Promise<No> {
  const { dados, tema, cores, tamanho } = ctx
  const { titulo } = tema.fontes
  const ajustado = await ajustarTitulo(dados.titulo, tema, {
    largura: tamanho.largura - MARGEM * 2,
    altura: ALTURA_TITULO,
    maximo: 148,
  })

  let destacou = false
  const linhas = ajustado.linhas.map((linha) => {
    const inicio = destacou ? -1 : posicaoDaPalavra(linha, dados.destaque)
    if (inicio < 0) return linhaDeTexto([linha])
    destacou = true
    const fim = inicio + dados.destaque.length
    return linhaDeTexto([
      linha.slice(0, inicio),
      el('span', { color: cores.destaque }, dados.destaque),
      linha.slice(fim),
    ])
  })

  return el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      width: '100%',
      height: '100%',
      boxSizing: 'border-box',
      padding: MARGEM,
      backgroundColor: cores.fundo,
    },
    [
      el(
        'div',
        {
          display: 'flex',
          flexDirection: 'column',
          fontFamily: titulo.familia,
          fontWeight: titulo.peso,
          fontSize: ajustado.tamanho,
          lineHeight: ENTRELINHA_TITULO,
          letterSpacing: ajustado.tamanho * ESPACAMENTO_TITULO,
          color: cores.texto,
        },
        linhas,
      ),
      await rodape(dados.subtitulo, ctx),
    ],
  )
}

function linhaDeTexto(partes: (string | No)[]): No {
  const filhos = partes
    .filter((p) => p !== '')
    .map((p) => (typeof p === 'string' ? el('span', {}, p) : p))
  return el('div', { display: 'flex', whiteSpace: 'pre' }, filhos)
}

/** Posição da palavra inteira no texto, ou -1. */
function posicaoDaPalavra(frase: string, palavra: string): number {
  const literal = palavra.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return frase.search(new RegExp(`(?<![\\p{L}\\p{N}])${literal}(?![\\p{L}\\p{N}])`, 'u'))
}
