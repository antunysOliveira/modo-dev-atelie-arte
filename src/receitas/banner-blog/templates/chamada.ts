import { z } from 'zod'
import type { Paleta, Tema } from '../../../nucleo/contratos.ts'
import { ajustarTexto, el, type No } from '../../../renderizadores/html/index.ts'
import { camposComuns, type ContextoTemplate, linhaDeTexto, naoCabe, texto } from '../comum.ts'
import { icone, nomeDeIcone } from '../icones.ts'

export const schemaChamada = z.strictObject({
  template: z.literal('chamada'),
  ...camposComuns('escura'),
  variacao: z.literal('escura', 'só existe na variação "escura".').default('escura'),
  /** Palavra curta na placa colorida, como "Grátis". */
  selo: texto(12),
  icone: nomeDeIcone,
  /** Um ou dois textos em painéis luminosos. Com dois, o ícone fica entre eles. */
  paineis: z.array(texto(24)).min(1).max(2).optional(),
})

type Contexto = ContextoTemplate<z.output<typeof schemaChamada>>

const TEXTO = { x: 56, largura: 580 }
const ARTE = { x: 672, largura: 472 }

/** Alto impacto: título pesado, selo colorido, ondas nos cantos e arte luminosa. */
export async function desenharChamada(ctx: Contexto): Promise<No> {
  const { cores } = ctx
  return el(
    'div',
    {
      display: 'flex',
      position: 'relative',
      width: '100%',
      height: '100%',
      overflow: 'hidden',
      backgroundColor: cores.fundo,
    },
    [
      brilho(cores),
      ondas(cores),
      coluna(TEXTO, await textos(ctx)),
      coluna(ARTE, await arte(ctx)),
      tracos(cores, { left: 1112, top: 24 }, 30),
    ],
  )
}

function coluna({ x, largura }: { x: number; largura: number }, filhos: No[]): No {
  return el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      position: 'absolute',
      left: x,
      top: 0,
      width: largura,
      height: '100%',
      alignItems: 'center',
      justifyContent: 'center',
    },
    filhos,
  )
}

async function textos({ dados, tema, cores }: Contexto): Promise<No[]> {
  const { impacto, corpo } = tema.fontes
  const titulo = await ajustarTexto(dados.titulo, {
    fonte: impacto,
    largura: TEXTO.largura,
    altura: 236,
    maximo: 112,
    minimo: 52,
    entrelinha: 1.05,
  })
  if (!titulo) naoCabe('titulo', 'Encurte o texto ou troque as palavras mais longas.')
  const selo = await ajustarTexto(dados.selo, {
    fonte: impacto,
    largura: 400,
    altura: 96,
    maximo: 76,
    minimo: 44,
    entrelinha: 1.2,
  })
  if (selo?.linhas.length !== 1) naoCabe('selo', 'Use uma palavra mais curta.')

  const filhos = [
    bloco(titulo.linhas, impacto, titulo.tamanho, 1.05, cores.texto),
    el(
      'div',
      {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: 104,
        marginTop: 22,
        paddingLeft: 52,
        paddingRight: 52,
        borderRadius: 40,
        backgroundImage: `linear-gradient(135deg, ${cores.destaque}, ${cores.destaqueClaro})`,
      },
      bloco(selo.linhas, impacto, selo.tamanho, 1.2, cores.fundo),
    ),
  ]
  if (dados.subtitulo) {
    const ajustado = await ajustarTexto(dados.subtitulo, {
      fonte: corpo,
      largura: TEXTO.largura,
      altura: 80,
      maximo: 34,
      minimo: 26,
      entrelinha: 1.25,
    })
    if (!ajustado) naoCabe('subtitulo', 'Encurte o texto.')
    filhos.push(
      el('div', { display: 'flex', marginTop: 22 }, bloco(ajustado.linhas, corpo, ajustado.tamanho, 1.25, cores.texto)),
    )
  }
  return filhos
}

function bloco(
  linhas: string[],
  fonte: Tema['fontes']['titulo'],
  tamanho: number,
  entrelinha: number,
  cor: string,
): No {
  return el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      fontFamily: fonte.familia,
      fontWeight: fonte.peso,
      fontSize: tamanho,
      lineHeight: entrelinha,
      color: cor,
    },
    linhas.map((linha) => linhaDeTexto(linha)),
  )
}

async function arte({ dados, tema, cores }: Contexto): Promise<No[]> {
  const [primeiro, segundo] = dados.paineis ?? []
  if (primeiro === undefined) return [placa(dados.icone, 320, cores)]
  if (segundo === undefined) {
    return [placa(dados.icone, 230, cores), await painel(primeiro, 0, 4, 26, tema, cores)]
  }
  return [
    await painel(primeiro, 0, -3, 0, tema, cores),
    el('div', { display: 'flex', marginTop: 16, marginBottom: 16 }, [
      icone(dados.icone, 88, cores.destaqueClaro, 3),
    ]),
    await painel(segundo, 1, 3, 0, tema, cores),
  ]
}

/** Ícone em uma placa colorida, levemente girada. */
function placa(nome: string, lado: number, cores: Paleta): No {
  return el(
    'div',
    {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: lado,
      height: lado,
      borderRadius: lado * 0.22,
      transform: 'rotate(-6deg)',
      backgroundImage: `linear-gradient(135deg, ${cores.destaqueClaro}, ${cores.destaque})`,
      boxShadow: `0 0 70px ${cores.destaque}99`,
    },
    [icone(nome, lado * 0.62, cores.fundo, 2)],
  )
}

async function painel(
  conteudo: string,
  indice: number,
  giro: number,
  margem: number,
  tema: Tema,
  cores: Paleta,
): Promise<No> {
  const { impacto } = tema.fontes
  const ajustado = await ajustarTexto(conteudo, {
    fonte: impacto,
    largura: 350,
    altura: 100,
    maximo: 72,
    minimo: 34,
    entrelinha: 1.15,
  })
  if (!ajustado) naoCabe(`paineis.${indice}`, 'Encurte o texto.')
  return el(
    'div',
    {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxSizing: 'border-box',
      width: 410,
      height: 134,
      marginTop: margem,
      borderRadius: 28,
      border: `4px solid ${cores.destaqueClaro}`,
      backgroundColor: cores.fundo,
      boxShadow: `0 0 44px ${cores.destaque}`,
      transform: `rotate(${giro}deg)`,
    },
    bloco(ajustado.linhas, impacto, ajustado.tamanho, 1.15, indice === 0 ? cores.texto : cores.destaqueClaro),
  )
}

/** Luz difusa atrás da arte. */
function brilho(cores: Paleta): No {
  return el('div', {
    position: 'absolute',
    left: 560,
    top: -65,
    width: 760,
    height: 760,
    backgroundImage: `radial-gradient(circle at center, ${cores.destaque}66 0%, ${cores.destaque}00 65%)`,
  })
}

const ONDA_FUNDO = 'M0 0H440C360 10 340 66 245 60C150 54 125 42 72 88C42 114 20 132 0 136Z'
const ONDA_FRENTE = 'M0 0H360C305 8 285 42 208 39C130 36 104 28 56 64C30 84 15 98 0 100Z'

/** Ondas em dois cantos opostos, fora da área do texto. */
function ondas(cores: Paleta): No {
  const canto = (transform: string) =>
    el(
      'g',
      {},
      [
        el('path', {}, undefined, { d: ONDA_FUNDO, fill: cores.destaque, 'fill-opacity': 0.4 }),
        el('path', {}, undefined, { d: ONDA_FRENTE, fill: 'url(#onda)' }),
      ],
      { transform },
    )
  return el(
    'svg',
    { position: 'absolute', left: 0, top: 0, width: 1200, height: 630 },
    [
      el('defs', {}, [
        el(
          'linearGradient',
          {},
          [
            el('stop', {}, undefined, { offset: '0', 'stop-color': cores.destaque }),
            el('stop', {}, undefined, { offset: '1', 'stop-color': cores.destaqueClaro }),
          ],
          { id: 'onda', x1: '0', y1: '0', x2: '1', y2: '0' },
        ),
      ]),
      canto('scale(1)'),
      canto('translate(1200 630) rotate(180) scale(1.15)'),
    ],
    { width: 1200, height: 630, viewBox: '0 0 1200 630' },
  )
}

/** Três tracinhos de ênfase. */
function tracos(cores: Paleta, posicao: Record<string, number>, giro: number): No {
  return el(
    'svg',
    { position: 'absolute', ...posicao, width: 70, height: 60, transform: `rotate(${giro}deg)` },
    ['M12 40L4 14', 'M35 34V4', 'M58 40L66 14'].map((d) => el('path', {}, undefined, { d })),
    {
      width: 70,
      height: 60,
      viewBox: '0 0 70 60',
      fill: 'none',
      stroke: cores.destaqueClaro,
      'stroke-width': 9,
      'stroke-linecap': 'round',
    },
  )
}
