import { z } from 'zod'
import type { Receita } from '../../nucleo/contratos.ts'
import { type EntradaHtml, renderizadorHtml } from '../../renderizadores/html/index.ts'
import { desenharTipografico, schemaTipografico } from './templates/tipografico.ts'

const schema = z.discriminatedUnion('template', [schemaTipografico], {
  error: (issue) =>
    issue.code === 'invalid_union' ? 'não existe nesta receita. Disponíveis: tipografico.' : undefined,
})

export const bannerBlog: Receita<z.output<typeof schema>, EntradaHtml> = {
  id: 'banner-blog',
  schema,
  tamanhos: [{ largura: 1200, altura: 630 }],
  usaTema: true,
  renderizador: renderizadorHtml,
  async montar({ dados, tema, tamanho }) {
    const cores = tema.cores[dados.variacao]
    return {
      arvore: await desenharTipografico({ dados, tema, cores, tamanho }),
      fontes: Object.values(tema.fontes),
      idioma: tema.idioma,
    }
  },
}
