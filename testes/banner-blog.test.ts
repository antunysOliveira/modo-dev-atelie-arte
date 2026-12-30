import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { Resvg } from '@resvg/resvg-js'
import { expect, test } from 'vitest'
import { criarMotor } from '../src/nucleo/motor.ts'
import { receitas, temas } from '../src/padrao.ts'

const motor = criarMotor({ receitas, temas })
const pasta = new URL('../src/receitas/banner-blog/exemplos/', import.meta.url)
const exemplos = Object.fromEntries(
  await Promise.all(
    (await readdir(pasta)).map(async (nome) => [
      nome.replace('.json', ''),
      JSON.parse(await readFile(new URL(nome, pasta), 'utf8')),
    ]),
  ),
)
const exemplo = exemplos.tipografico
const com = (dados: object) => ({ ...exemplo, dados: { ...exemplo.dados, ...dados } })

const LARGURA = 1200
const ALTURA = 630

/** Diz se há algo diferente do fundo dentro do retângulo. */
function leitor(png: Uint8Array, [fx, fy]: [number, number] | number[] = [0, 0]) {
  const uri = `data:image/png;base64,${Buffer.from(png).toString('base64')}`
  const { pixels, width, height } = new Resvg(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${ALTURA}"><image width="${LARGURA}" height="${ALTURA}" href="${uri}"/></svg>`,
  ).render()
  expect([width, height]).toEqual([LARGURA, ALTURA])
  const fundo = pixels.readUInt32BE((fy! * LARGURA + fx!) * 4)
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

// Retângulos que precisam ficar lisos, em volta da coluna de texto.
const LIVRES: Record<string, [number, number, number, number][]> = {
  terminal: [[0, 0, 64, ALTURA], [0, 0, LARGURA, 64], [640, 0, 680, ALTURA], [0, 566, LARGURA, ALTURA]],
  icone: [[0, 0, 64, ALTURA], [0, 0, LARGURA, 64], [640, 0, 740, ALTURA], [0, 566, LARGURA, ALTURA]],
  geometrico: [[0, 0, 64, ALTURA], [0, 0, 640, 64], [640, 0, 676, ALTURA], [0, 566, 640, ALTURA]],
  chamada: [[10, 150, 50, 560], [70, 566, 600, ALTURA]],
}

for (const [template, livres] of Object.entries(LIVRES)) {
  test.each(titulos.map(([titulo]) => titulo))(`${template}: "%s" não vaza da coluna`, async (titulo) => {
    const pedido = structuredClone(exemplos[template])
    pedido.dados.titulo = titulo
    const { bytes } = await motor.gerar(pedido)
    await mkdir('saida/testes', { recursive: true })
    await writeFile(`saida/testes/${template}-${titulos.findIndex(([t]) => t === titulo)}.png`, bytes)
    // O brilho da chamada é decorativo; lê só a faixa do texto.
    const temConteudo = leitor(bytes, template === 'chamada' ? [20, 400] : [0, 0])
    for (const area of livres) expect(temConteudo(...area), area.join(' ')).toBe(false)
  })
}

test.each(Object.keys(exemplos))('exemplo %s: mesmo pedido, mesmos bytes, em outro motor', async (nome) => {
  const a = await motor.gerar(exemplos[nome])
  const b = await criarMotor({ receitas, temas }).gerar(structuredClone(exemplos[nome]))
  expect(Buffer.from(a.bytes).equals(Buffer.from(b.bytes))).toBe(true)
})

test.each(temas.flatMap((t) => Object.keys(exemplos).map((e) => [t.id, e] as const)))(
  'tema %s funciona no template %s',
  async (tema, nome) => {
    expect((await motor.gerar({ ...exemplos[nome], tema })).bytes.length).toBeGreaterThan(5000)
  },
)

test.each([
  ['icone', { icone: 'shild-plus' }, 'dados.icone: "shild-plus" não existe. Você quis dizer "shield-plus"?'],
  ['icone', { icone: 'constructor' }, 'dados.icone: "constructor" não existe'],
  ['geometrico', { icone: undefined }, 'dados.icone: é obrigatório'],
  ['terminal', { comando: 'x'.repeat(23) }, 'dados.comando: passa do limite'],
  ['chamada', { selo: 'WWWWWWWWWWWW' }, 'dados.selo: não cabe'],
  ['chamada', { paineis: ['Oi', 'W'.repeat(24)] }, 'dados.paineis.1: não cabe'],
  ['chamada', { paineis: ['a', 'b', 'c'] }, 'dados.paineis: '],
  ['chamada', { variacao: 'clara' }, 'dados.variacao: só existe na variação "escura"'],
])('%s recusa %o', async (nome, dados, mensagem) => {
  const pedido = exemplos[nome]
  await expect(motor.gerar({ ...pedido, dados: { ...pedido.dados, ...dados } })).rejects.toThrow(mensagem)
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
  ['template ausente', { template: undefined }, 'dados.template: '],
  ['campo de outro template', { icone: 'car' }, 'dados.icone: campo desconhecido'],
  ['variação que não existe', { variacao: 'azul' }, 'dados.variacao: '],
])('recusa %s', async (_nome, dados, mensagem) => {
  await expect(motor.gerar(com(dados))).rejects.toThrow(mensagem)
})

test('recusa tema que não existe', async () => {
  await expect(motor.gerar({ ...exemplo, tema: 'x' })).rejects.toThrow('tema: "x" não existe. Disponíveis: mododev, ')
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
