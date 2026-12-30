import type { Tema } from '../nucleo/contratos.ts'
import { fontesPadrao } from './fontes.ts'

export const healthInsurance: Tema = {
  id: 'health-insurance',
  nome: 'Premium & Copay',
  idioma: 'en-US',
  cores: {
    escura: {
      fundo: '#0d0d0d',
      superficie: '#181818',
      borda: '#2e2e2e',
      texto: '#f2f2f2',
      textoSuave: '#989898',
      destaque: '#2dc5a6',
      destaqueClaro: '#65dfaf',
    },
    clara: {
      fundo: '#eff5f3',
      superficie: '#ffffff',
      borda: '#cfdeda',
      texto: '#0d0d0d',
      textoSuave: '#4f5a56',
      destaque: '#006e5f',
      destaqueClaro: '#2dc5a6',
    },
  },
  fontes: fontesPadrao,
  logo: { arquivo: new URL('../../logos/health-insurance.png', import.meta.url) },
}
