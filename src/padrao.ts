import type { ReceitaQualquer, Tema } from './nucleo/contratos.ts'
import { bannerBlog } from './receitas/banner-blog/index.ts'
import { autoInsurance } from './temas/auto-insurance.ts'
import { healthInsurance } from './temas/health-insurance.ts'
import { mododev } from './temas/mododev.ts'

/** O que vem instalado. Receita ou tema novo entra aqui. */
export const receitas: ReceitaQualquer[] = [bannerBlog]
export const temas: Tema[] = [mododev, healthInsurance, autoInsurance]
