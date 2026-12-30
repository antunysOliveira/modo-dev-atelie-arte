import { expect, test } from 'vitest'
import { z } from 'zod'
import type { Receita, Renderizador } from '../src/nucleo/contratos.ts'
import { criarMotor } from '../src/nucleo/motor.ts'

// Um segundo tipo de imagem, com renderizador próprio e sem tema, montado só com o que é público.
type Grade = { paleta: string[]; grade: number[][] }

const renderizadorPixel: Renderizador<Grade> = {
  id: 'pixel',
  async renderizar({ paleta, grade }) {
    const texto = grade.map((linha) => linha.map((i) => paleta[i]).join(' ')).join('\n')
    return { bytes: new TextEncoder().encode(texto), mime: 'text/plain', extensao: 'txt' }
  },
}

const iconeJogo: Receita<Grade, Grade> = {
  id: 'icone-jogo',
  schema: z.strictObject({ paleta: z.array(z.string()), grade: z.array(z.array(z.int())) }),
  tamanhos: [{ largura: 32, altura: 32 }],
  usaTema: false,
  renderizador: renderizadorPixel,
  montar: async ({ dados }) => dados,
}

const motor = criarMotor({ receitas: [iconeJogo] })
const pedido = {
  receita: 'icone-jogo',
  tamanho: { largura: 32, altura: 32 },
  dados: { paleta: ['a', 'b'], grade: [[0, 1], [1, 0]] },
}

test('uma receita nova funciona sem mudança no núcleo', async () => {
  const arquivo = await motor.gerar(pedido)
  expect(new TextDecoder().decode(arquivo.bytes)).toBe('a b\nb a')
})

test.each([
  ['receita que não existe', { ...pedido, receita: 'x' }, 'receita: "x" não existe. Disponíveis: icone-jogo.'],
  ['tamanho não aceito', { ...pedido, tamanho: { largura: 1, altura: 1 } }, 'tamanho: 1x1 não é aceito'],
  ['tema em receita sem tema', { ...pedido, tema: 'x' }, 'tema: a receita "icone-jogo" não usa tema'],
  ['campo desconhecido', { ...pedido, cor: 1 }, 'cor: campo desconhecido'],
  ['dado de tipo errado', { ...pedido, dados: { paleta: ['a'], grade: [['z']] } }, 'dados.grade.0.0: '],
  ['pedido que não é objeto', null, 'pedido: '],
])('recusa %s', async (_nome, entrada, mensagem) => {
  await expect(motor.gerar(entrada)).rejects.toThrow(mensagem)
})
