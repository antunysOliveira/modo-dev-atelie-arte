import { createRequire } from 'node:module'
import { z } from 'zod'
import { el, type No } from '../../renderizadores/html/index.ts'

type Forma = [tipo: string, atributos: Record<string, string>]

const icones: Record<string, Forma[]> = createRequire(import.meta.url)('lucide-static/icon-nodes.json')

/** Nome de um ícone do Lucide: https://lucide.dev/icons */
export const nomeDeIcone = z.string().superRefine((nome, ctx) => {
  if (Object.hasOwn(icones, nome)) return
  const parecido = maisParecido(nome)
  ctx.addIssue({
    code: 'custom',
    message: `"${nome}" não existe.${parecido ? ` Você quis dizer "${parecido}"?` : ' Veja os nomes em lucide.dev/icons.'}`,
  })
})

export function icone(nome: string, lado: number, cor: string, traco = 2): No {
  const formas = icones[nome]
  if (!formas) throw new Error(`Ícone "${nome}" não existe.`)
  return el(
    'svg',
    { width: lado, height: lado },
    formas.map(([tipo, atributos]) => el(tipo, {}, undefined, atributos)),
    {
      width: lado,
      height: lado,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: cor,
      'stroke-width': traco,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    },
  )
}

function maisParecido(nome: string): string | undefined {
  let melhor: string | undefined
  let menor = Math.min(3, Math.floor(nome.length / 2)) + 1
  for (const candidato of Object.keys(icones)) {
    if (Math.abs(candidato.length - nome.length) >= menor) continue
    const d = distancia(nome.toLowerCase(), candidato)
    if (d < menor) {
      menor = d
      melhor = candidato
    }
  }
  return melhor
}

/** Distância de Levenshtein. */
function distancia(a: string, b: string): number {
  let anterior = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const atual = [i]
    for (let j = 1; j <= b.length; j++) {
      atual.push(
        Math.min(anterior[j]! + 1, atual[j - 1]! + 1, anterior[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)),
      )
    }
    anterior = atual
  }
  return anterior[b.length]!
}
