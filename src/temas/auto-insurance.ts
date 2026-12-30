import type { Tema } from '../nucleo/contratos.ts'
import { fontesPadrao } from './fontes.ts'

export const autoInsurance: Tema = {
  id: 'auto-insurance',
  nome: 'Auto Insurance Blog',
  idioma: 'en-US',
  cores: {
    escura: {
      fundo: '#0d0d0d',
      superficie: '#181818',
      borda: '#2e2e2e',
      texto: '#f2f2f2',
      textoSuave: '#989898',
      destaque: '#4dacf6',
      destaqueClaro: '#58cef8',
    },
    clara: {
      fundo: '#eff3f8',
      superficie: '#ffffff',
      borda: '#cdd9e6',
      texto: '#0d0d0d',
      textoSuave: '#4f5862',
      destaque: '#005fa8',
      destaqueClaro: '#4dacf6',
    },
  },
  fontes: fontesPadrao,
  logo: { arquivo: new URL('../../logos/auto-insurance.png', import.meta.url) },
}
