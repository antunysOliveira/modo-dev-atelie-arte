import type { Tema } from '../nucleo/contratos.ts'

const fonte = (nome: string) => new URL(`../../fontes/${nome}.woff2`, import.meta.url)

export const mododev: Tema = {
  id: 'mododev',
  nome: 'Modo Dev',
  idioma: 'pt-BR',
  cores: {
    escura: {
      fundo: '#0d0d0d',
      superficie: '#181818',
      texto: '#f2f2f2',
      textoSuave: '#989898',
      destaque: '#f1683b',
    },
    clara: {
      fundo: '#f4f2f0',
      superficie: '#ffffff',
      texto: '#0d0d0d',
      textoSuave: '#5c5855',
      destaque: '#bf3c17',
    },
  },
  fontes: {
    titulo: { familia: 'Sora', peso: 700, arquivo: fonte('sora-700') },
    corpo: { familia: 'Manrope', peso: 500, arquivo: fonte('manrope-500') },
    mono: { familia: 'JetBrains Mono', peso: 400, arquivo: fonte('jetbrains-mono-400') },
  },
  logo: new URL('../../logos/mododev.png', import.meta.url),
}
