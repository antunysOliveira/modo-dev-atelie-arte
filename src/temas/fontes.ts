import type { Tema } from '../nucleo/contratos.ts'

const arquivo = (nome: string) => new URL(`../../fontes/${nome}.woff2`, import.meta.url)

/** As três marcas usam a mesma família de fontes. */
export const fontesPadrao: Tema['fontes'] = {
  titulo: { familia: 'Sora', peso: 700, arquivo: arquivo('sora-700') },
  impacto: { familia: 'Sora', peso: 800, arquivo: arquivo('sora-800') },
  corpo: { familia: 'Manrope', peso: 500, arquivo: arquivo('manrope-500') },
  mono: { familia: 'JetBrains Mono', peso: 400, arquivo: arquivo('jetbrains-mono-400') },
}
