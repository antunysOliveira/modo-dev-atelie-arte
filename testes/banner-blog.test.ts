import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { Resvg } from '@resvg/resvg-js'
import { expect, test } from 'vitest'
import { criarMotor } from '../src/nucleo/motor.ts'
import { receitas, temas } from '../src/padrao.ts'

const motor = criarMotor({ receitas, temas })
const exemplo = JSON.parse(
  await readFile(new URL('../src/receitas/banner-blog/exemplos/tipografico.json', import.meta.url), 'utf8'),
)
const com = (dados: object) => ({ ...exemplo, dados: { ...exemplo.dados, ...dados } })

const LARGURA = 1200
const ALTURA = 630

/** Diz se há algo diferente do fundo dentro do retângulo. */
function leitor(png: Uint8Array) {
  const uri = `data:image/png;base64,${Buffer.from(png).toString('base64')}`
  const { pixels, width, height } = new Resvg(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${ALTURA}"><image width="${LARGURA}" height="${ALTURA}" href="${uri}"/></svg>`,
  ).render()
  expect([width, height]).toEqual([LARGURA, ALTURA])
  const fundo = pixels.readUInt32BE(0)
  return (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) if (pixels.readUInt32BE((y * LARGURA + x) * 4) !== fundo) return true
    return false
  }
}

const titulos = [
  ['O que é RAG?', 'RAG'],
  ['Automatize revisões de código com agentes', 'agentes'],
  ['Inteligência artificial: visão e ação', 'visão'],
  ['Internacionalização sem complicação', 'complicação'],
  ['Engenharia de prompt ainda importa?', 'importa'],
] as const

for (const variacao of ['escura', 'clara']) {
  test.each(titulos)(`"%s" cabe na área segura (${variacao})`, async (titulo, destaque) => {
    const { bytes } = await motor.gerar(com({ titulo, destaque, variacao }))
    await mkdir('saida/testes', { recursive: true })
    await writeFile(`saida/testes/${destaque}-${variacao}.png`, bytes)

    const temConteudo = leitor(bytes)
    const borda = 64
    expect(temConteudo(0, 0, LARGURA, borda), 'borda de cima').toBe(false)
    expect(temConteudo(0, ALTURA - borda, LARGURA, ALTURA), 'borda de baixo').toBe(false)
    expect(temConteudo(0, 0, borda, ALTURA), 'borda esquerda').toBe(false)
    expect(temConteudo(LARGURA - borda, 0, LARGURA, ALTURA), 'borda direita').toBe(false)
    expect(temConteudo(72, 480, 700, 558), 'subtítulo').toBe(true)
    expect(temConteudo(880, 490, 1128, 558), 'marca').toBe(true)
    expect(temConteudo(72, 463, 1128, 485), 'respiro entre título e rodapé').toBe(false)
  })
}

test('o mesmo pedido gera os mesmos bytes, mesmo em outro motor', async () => {
  const a = await motor.gerar(exemplo)
  const b = await criarMotor({ receitas, temas }).gerar(structuredClone(exemplo))
  expect(Buffer.from(a.bytes).equals(Buffer.from(b.bytes))).toBe(true)
})

test('acento decomposto gera a mesma imagem que acento composto', async () => {
  const dados = { titulo: 'Inteligência artificial: visão e ação', destaque: 'visão' }
  const a = await motor.gerar(com(dados))
  const b = await motor.gerar(
    com({ titulo: dados.titulo.normalize('NFD'), destaque: dados.destaque.normalize('NFD') }),
  )
  expect(Buffer.from(a.bytes).equals(Buffer.from(b.bytes))).toBe(true)
})

test.each([
  ['título longo', { titulo: 'a'.repeat(46) }, 'dados.titulo: passa do limite de 45 caracteres'],
  ['título que não cabe', { titulo: 'W'.repeat(45), destaque: 'W'.repeat(45) }, 'dados.titulo: não cabe'],
  ['título vazio', { titulo: '  ' }, 'dados.titulo: não pode ficar vazio'],
  ['emoji', { titulo: 'Olá 🚀', destaque: 'Olá' }, 'dados.titulo: tem caractere que a fonte não desenha'],
  ['subtítulo que não cabe', { subtitulo: 'W'.repeat(80) }, 'dados.subtitulo: não cabe'],
  ['destaque fora do título', { destaque: 'agente' }, 'dados.destaque: precisa ser uma palavra inteira'],
  ['destaque que é pedaço de palavra', { destaque: 'import' }, 'dados.destaque: precisa ser uma palavra inteira'],
  ['destaque ausente', { destaque: undefined }, 'dados.destaque: é obrigatório'],
  ['template que não existe', { template: 'x' }, 'dados.template: não existe nesta receita'],
  ['campo de outro template', { icone: 'car' }, 'dados.icone: campo desconhecido'],
  ['variação que não existe', { variacao: 'azul' }, 'dados.variacao: '],
])('recusa %s', async (_nome, dados, mensagem) => {
  await expect(motor.gerar(com(dados))).rejects.toThrow(mensagem)
})

test('recusa tema que não existe', async () => {
  await expect(motor.gerar({ ...exemplo, tema: 'x' })).rejects.toThrow('tema: "x" não existe. Disponíveis: mododev.')
})

test.each(temas.flatMap((t) => Object.entries(t.cores).map(([v, c]) => [t.id, v, c] as const)))(
  'contraste do tema %s (%s)',
  (_id, _variacao, cores) => {
    expect(contraste(cores.texto, cores.fundo)).toBeGreaterThanOrEqual(7)
    expect(contraste(cores.textoSuave, cores.fundo)).toBeGreaterThanOrEqual(4.5)
    expect(contraste(cores.destaque, cores.fundo)).toBeGreaterThanOrEqual(4.5)
  },
)

function contraste(a: string, b: string): number {
  const [maior, menor] = [luminancia(a), luminancia(b)].sort((x, y) => y - x) as [number, number]
  return (maior + 0.05) / (menor + 0.05)
}

function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
