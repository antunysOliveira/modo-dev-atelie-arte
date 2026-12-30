#!/usr/bin/env node
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { ErroPedido } from './nucleo/erros.ts'
import { criarMotor } from './nucleo/motor.ts'
import { receitas, temas } from './padrao.ts'

const USO = 'Uso: atelie gerar <pedido.json> --saida <imagem.png>'

/** Problema que a pessoa resolve sozinha; não precisa de rastro de pilha. */
class ErroUso extends Error {}

async function principal(): Promise<void> {
  const { comando, entrada, saida } = lerArgumentos()
  if (comando !== 'gerar' || !entrada || !saida) throw new ErroUso(USO)

  const arquivo = await criarMotor({ receitas, temas }).gerar(await lerPedido(entrada))
  if (!saida.toLowerCase().endsWith(`.${arquivo.extensao}`)) {
    throw new ErroUso(`--saida: o arquivo precisa terminar em .${arquivo.extensao}`)
  }
  await mkdir(dirname(resolve(saida)), { recursive: true })
  await writeFile(saida, arquivo.bytes)
  console.log(`Imagem criada: ${saida}`)
}

function lerArgumentos() {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: { saida: { type: 'string', short: 's' } },
    })
    return { comando: positionals[0], entrada: positionals[1], saida: values.saida }
  } catch {
    throw new ErroUso(USO)
  }
}

async function lerPedido(caminho: string): Promise<unknown> {
  let conteudo: string
  try {
    conteudo = await readFile(caminho, 'utf8')
  } catch {
    throw new ErroUso(`Não consegui ler o arquivo "${caminho}".`)
  }
  try {
    return JSON.parse(conteudo.replace(/^\uFEFF/, ''))
  } catch (erro) {
    throw new ErroUso(`"${caminho}" não é um JSON válido: ${(erro as Error).message}`)
  }
}

principal().catch((erro: unknown) => {
  if (erro instanceof ErroPedido) console.error(`Pedido inválido:\n${erro.message.replace(/^/gm, '  ')}`)
  else if (erro instanceof ErroUso) console.error(erro.message)
  else console.error(erro)
  process.exitCode = 1
})
