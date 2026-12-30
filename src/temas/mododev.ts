import type { Tema } from '../nucleo/contratos.ts'
import { fontesPadrao } from './fontes.ts'

export const mododev: Tema = {
  id: 'mododev',
  nome: 'Modo Dev',
  idioma: 'pt-BR',
  cores: {
    escura: {
      fundo: '#0d0d0d',
      superficie: '#181818',
      borda: '#2e2e2e',
      texto: '#f2f2f2',
      textoSuave: '#989898',
      destaque: '#f1683b',
      destaqueClaro: '#ff932a',
    },
    clara: {
      fundo: '#f4f2f0',
      superficie: '#ffffff',
      borda: '#dcd7d2',
      texto: '#0d0d0d',
      textoSuave: '#5c5855',
      destaque: '#bf3c17',
      destaqueClaro: '#f1683b',
    },
  },
  fontes: fontesPadrao,
  logo: { arquivo: new URL('../../logos/mododev.png', import.meta.url), placa: '#ffffff' },
}
