import { z } from 'zod'
import { el, type No } from '../../../renderizadores/html/index.ts'
import {
  ajustarTitulo,
  blocoTitulo,
  camposComuns,
  type ContextoTemplate,
  linhaDeTexto,
  MARGEM,
  moldura,
  rodape,
  texto,
} from '../comum.ts'

export const schemaTipografico = z
  .strictObject({
    template: z.literal('tipografico'),
    ...camposComuns('escura'),
    destaque: texto(45).regex(/^\S+$/, 'precisa ser uma palavra só.'),
  })
  .refine((d) => posicaoDaPalavra(d.titulo, d.destaque) >= 0, {
    path: ['destaque'],
    error: 'precisa ser uma palavra inteira do título, escrita do mesmo jeito.',
  })

/** Só texto: título grande, com uma palavra na cor de destaque. */
export async function desenharTipografico(
  ctx: ContextoTemplate<z.output<typeof schemaTipografico>>,
): Promise<No> {
  const { dados, tema, cores, tamanho } = ctx
  const ajustado = await ajustarTitulo(dados.titulo, tema, {
    largura: tamanho.largura - MARGEM * 2,
    altura: 370,
    maximo: 148,
  })

  let destacou = false
  const desenharLinha = (linha: string): No => {
    const inicio = destacou ? -1 : posicaoDaPalavra(linha, dados.destaque)
    if (inicio < 0) return linhaDeTexto(linha)
    destacou = true
    const fim = inicio + dados.destaque.length
    return linhaDeTexto([
      el('span', {}, linha.slice(0, inicio)),
      el('span', { color: cores.destaque }, dados.destaque),
      el('span', {}, linha.slice(fim)),
    ])
  }

  return moldura(ctx, { flexDirection: 'column' }, [
    blocoTitulo(ajustado, ctx, desenharLinha),
    await rodape(dados.subtitulo, ctx),
  ])
}

/** Posição da palavra inteira no texto, ou -1. */
function posicaoDaPalavra(frase: string, palavra: string): number {
  const literal = palavra.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return frase.search(new RegExp(`(?<![\\p{L}\\p{N}])${literal}(?![\\p{L}\\p{N}])`, 'u'))
}
