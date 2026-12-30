import { z } from 'zod'
import { ajustarTexto, el, type No } from '../../../renderizadores/html/index.ts'
import { camposComuns, colunaDeTexto, type ContextoTemplate, moldura, naoCabe, texto } from '../comum.ts'
import { icone, nomeDeIcone } from '../icones.ts'

export const schemaTerminal = z.strictObject({
  template: z.literal('terminal'),
  ...camposComuns('escura'),
  icone: nomeDeIcone.default('terminal'),
  /** Texto digitado no terminal. Sem ele, aparece só o cursor. */
  comando: texto(22).optional(),
})

const JANELA = 440
const RECUO = 36

/** Título à esquerda e uma janela de terminal à direita. */
export async function desenharTerminal(
  ctx: ContextoTemplate<z.output<typeof schemaTerminal>>,
): Promise<No> {
  return moldura(ctx, {}, [await colunaDeTexto(ctx), await janela(ctx)])
}

async function janela({ dados, tema }: ContextoTemplate<z.output<typeof schemaTerminal>>): Promise<No> {
  // A janela é escura nas duas variações, como um terminal de verdade.
  const cores = tema.cores.escura
  const { mono } = tema.fontes
  const bolinha = () => el('div', { width: 16, height: 16, borderRadius: 8, backgroundColor: cores.borda })

  const digitado: No[] = [el('span', { color: cores.destaque }, '$')]
  let fonte = 32
  if (dados.comando) {
    const ajustado = await ajustarTexto(dados.comando, {
      fonte: mono,
      largura: JANELA - RECUO * 2 - 60,
      altura: 45,
      maximo: 32,
      minimo: 22,
      entrelinha: 1.4,
    })
    if (ajustado?.linhas.length !== 1) naoCabe('comando', 'Encurte o texto.')
    fonte = ajustado.tamanho
    digitado.push(el('span', { whiteSpace: 'pre' }, dados.comando))
  }
  digitado.push(el('div', { width: fonte * 0.55, height: fonte * 1.15, backgroundColor: cores.destaque }))

  return el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      boxSizing: 'border-box',
      width: JANELA,
      height: '100%',
      borderRadius: 20,
      border: `2px solid ${cores.borda}`,
      backgroundColor: cores.superficie,
      overflow: 'hidden',
    },
    [
      el(
        'div',
        {
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          height: 60,
          paddingLeft: 24,
          borderBottom: `2px solid ${cores.borda}`,
        },
        [bolinha(), bolinha(), bolinha()],
      ),
      el(
        'div',
        {
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          flexGrow: 1,
          padding: RECUO,
        },
        [
          icone(dados.icone, 230, cores.texto, 1.5),
          el(
            'div',
            {
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              fontFamily: mono.familia,
              fontWeight: mono.peso,
              fontSize: fonte,
              color: cores.texto,
            },
            digitado,
          ),
        ],
      ),
    ],
  )
}
