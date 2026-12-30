import { z } from 'zod'
import { el, type No } from '../../../renderizadores/html/index.ts'
import { camposComuns, colunaDeTexto, type ContextoTemplate, moldura } from '../comum.ts'
import { icone, nomeDeIcone } from '../icones.ts'

export const schemaGeometrico = z.strictObject({
  template: z.literal('geometrico'),
  ...camposComuns('escura'),
  icone: nomeDeIcone,
})

const RAIO_GRANDE = 520
const RAIO_PEQUENO = 130

/** Formas grandes cortadas pela borda direita; o título fica sobre área lisa. */
export async function desenharGeometrico(
  ctx: ContextoTemplate<z.output<typeof schemaGeometrico>>,
): Promise<No> {
  const { cores, dados } = ctx
  return moldura(ctx, { overflow: 'hidden' }, [
    circulo(RAIO_PEQUENO, { right: 170, top: -RAIO_PEQUENO }, cores.borda),
    circulo(RAIO_GRANDE, { right: -RAIO_GRANDE, bottom: -RAIO_GRANDE }, cores.destaque),
    el('div', { display: 'flex', position: 'absolute', right: 84, bottom: 100 }, [
      icone(dados.icone, 260, cores.fundo, 1.75),
    ]),
    await colunaDeTexto(ctx),
  ])
}

function circulo(raio: number, posicao: Record<string, number>, cor: string): No {
  return el('div', {
    position: 'absolute',
    ...posicao,
    width: raio * 2,
    height: raio * 2,
    borderRadius: raio,
    backgroundColor: cor,
  })
}
