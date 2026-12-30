import { z } from 'zod'
import type { Receita } from '../../nucleo/contratos.ts'
import { type EntradaHtml, type No, renderizadorHtml } from '../../renderizadores/html/index.ts'
import type { ContextoTemplate } from './comum.ts'
import { desenharChamada, schemaChamada } from './templates/chamada.ts'
import { desenharGeometrico, schemaGeometrico } from './templates/geometrico.ts'
import { desenharIcone, schemaIcone } from './templates/icone.ts'
import { desenharTerminal, schemaTerminal } from './templates/terminal.ts'
import { desenharTipografico, schemaTipografico } from './templates/tipografico.ts'

const schema = z.discriminatedUnion(
  'template',
  [schemaTerminal, schemaTipografico, schemaIcone, schemaGeometrico, schemaChamada],
  {
    error: (issue) =>
      issue.code === 'invalid_union'
        ? 'não existe nesta receita. Disponíveis: terminal, tipografico, icone, geometrico, chamada.'
        : undefined,
  },
)

type Dados = z.output<typeof schema>

export const bannerBlog: Receita<Dados, EntradaHtml> = {
  id: 'banner-blog',
  schema,
  tamanhos: [{ largura: 1200, altura: 630 }],
  usaTema: true,
  renderizador: renderizadorHtml,
  async montar({ dados, tema, tamanho }) {
    return {
      arvore: await desenhar(dados, { tema, tamanho, cores: tema.cores[dados.variacao] }),
      fontes: Object.values(tema.fontes),
      idioma: tema.idioma,
    }
  },
}

function desenhar(dados: Dados, ctx: Omit<ContextoTemplate<Dados>, 'dados'>): Promise<No> {
  switch (dados.template) {
    case 'terminal':
      return desenharTerminal({ ...ctx, dados })
    case 'tipografico':
      return desenharTipografico({ ...ctx, dados })
    case 'icone':
      return desenharIcone({ ...ctx, dados })
    case 'geometrico':
      return desenharGeometrico({ ...ctx, dados })
    case 'chamada':
      return desenharChamada({ ...ctx, dados })
  }
}
