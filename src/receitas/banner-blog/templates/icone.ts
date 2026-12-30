import { z } from 'zod'
import { el, type No } from '../../../renderizadores/html/index.ts'
import { camposComuns, colunaDeTexto, type ContextoTemplate, moldura } from '../comum.ts'
import { icone, nomeDeIcone } from '../icones.ts'

export const schemaIcone = z.strictObject({
  template: z.literal('icone'),
  ...camposComuns('clara'),
  icone: nomeDeIcone,
})

/** Título à esquerda, ícone grande à direita e bastante espaço vazio. */
export async function desenharIcone(
  ctx: ContextoTemplate<z.output<typeof schemaIcone>>,
): Promise<No> {
  return moldura(ctx, {}, [
    await colunaDeTexto(ctx),
    el('div', { display: 'flex', alignItems: 'center', height: '100%' }, [
      icone(ctx.dados.icone, 380, ctx.cores.destaque, 1.5),
    ]),
  ])
}
