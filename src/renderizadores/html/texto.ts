import type { Fonte } from '../../nucleo/contratos.ts'
import { el } from './no.ts'
import { paraSvg } from './svg.ts'

export interface TextoAjustado {
  tamanho: number
  linhas: string[]
}

interface Limites {
  fonte: Fonte
  largura: number
  altura: number
  /** Tamanhos de fonte em px. */
  maximo: number
  minimo: number
  /** Múltiplo do tamanho da fonte. */
  entrelinha: number
  /** Em "em", como -0.03. */
  espacamento?: number
}

const BASE = 200
const FOLGA = 0.99
const larguras = new Map<string, Promise<number>>()

/** Largura do texto em uma linha, para fonte de 1 px. Usa o mesmo motor que desenha. */
export function medir(texto: string, fonte: Fonte, espacamento = 0): Promise<number> {
  const chave = JSON.stringify([fonte.arquivo.href, espacamento, texto])
  let largura = larguras.get(chave)
  if (!largura) {
    largura = paraSvg(
      el(
        'div',
        {
          display: 'flex',
          whiteSpace: 'pre',
          fontFamily: fonte.familia,
          fontWeight: fonte.peso,
          fontSize: BASE,
          letterSpacing: BASE * espacamento,
        },
        texto,
      ),
      [fonte],
      { height: BASE * 2 },
    ).then((svg) => {
      const valor = /^<svg[^>]*\swidth="([\d.]+)"/.exec(svg)?.[1]
      if (!valor) throw new Error('O Satori não informou a largura do texto.')
      return Number(valor) / BASE
    })
    larguras.set(chave, largura)
  }
  return largura
}

/**
 * Escolhe as quebras de linha que permitem a maior fonte dentro da área.
 * Devolve null se não couber nem no tamanho mínimo. Nunca corta o texto.
 */
export async function ajustarTexto(texto: string, limites: Limites): Promise<TextoAjustado | null> {
  const { fonte, largura, altura, maximo, minimo, entrelinha, espacamento = 0 } = limites
  const palavras = texto.split(/\s+/).filter(Boolean)
  const maxLinhas = Math.min(palavras.length, Math.floor(altura / (minimo * entrelinha)))

  let melhor: TextoAjustado | null = null
  for (let n = 1; n <= maxLinhas; n++) {
    const { linhas, maior } = await dividir(palavras, n, (t) => medir(t, fonte, espacamento))
    const tamanho = Math.floor(
      Math.min(maximo, (largura * FOLGA) / maior, altura / (n * entrelinha)),
    )
    if (tamanho >= minimo && tamanho > (melhor?.tamanho ?? 0)) melhor = { tamanho, linhas }
  }
  return melhor
}

/** Divide em exatamente n linhas, com a linha mais larga tão curta quanto possível. */
async function dividir(
  palavras: string[],
  n: number,
  medirLinha: (texto: string) => Promise<number>,
): Promise<{ linhas: string[]; maior: number }> {
  if (n === 1) {
    const linha = palavras.join(' ')
    return { linhas: [linha], maior: await medirLinha(linha) }
  }
  let melhor: { linhas: string[]; maior: number } | undefined
  for (let corte = 1; corte <= palavras.length - (n - 1); corte++) {
    const primeira = palavras.slice(0, corte).join(' ')
    const largura = await medirLinha(primeira)
    if (melhor && largura >= melhor.maior) break
    const resto = await dividir(palavras.slice(corte), n - 1, medirLinha)
    const maior = Math.max(largura, resto.maior)
    if (!melhor || maior < melhor.maior) melhor = { linhas: [primeira, ...resto.linhas], maior }
  }
  return melhor!
}
