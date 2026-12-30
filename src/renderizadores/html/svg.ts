import { readFile } from 'node:fs/promises'
import satori, { type SatoriOptions } from 'satori'
import type { Fonte } from '../../nucleo/contratos.ts'
import type { No } from './no.ts'

const arquivos = new Map<string, Promise<Buffer>>()

function lerFonte(arquivo: URL): Promise<Buffer> {
  let dados = arquivos.get(arquivo.href)
  if (!dados) {
    dados = readFile(arquivo)
    arquivos.set(arquivo.href, dados)
  }
  return dados
}

export async function paraSvg(
  arvore: No,
  fontes: readonly Fonte[],
  medidas: { width: number; height: number } | { height: number },
  idioma?: string,
): Promise<string> {
  const raiz = idioma ? { ...arvore, props: { ...arvore.props, lang: idioma } } : arvore
  const opcoes = {
    ...medidas,
    fonts: await Promise.all(
      fontes.map(async (f) => ({ name: f.familia, weight: f.peso, data: await lerFonte(f.arquivo) })),
    ),
  } as SatoriOptions
  return satori(raiz as Parameters<typeof satori>[0], opcoes)
}
