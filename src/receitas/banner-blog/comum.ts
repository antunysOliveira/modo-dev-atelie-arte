import { readFile } from 'node:fs/promises'
import { z } from 'zod'
import type { Paleta, Tamanho, Tema } from '../../nucleo/contratos.ts'
import { ErroPedido } from '../../nucleo/erros.ts'
import { ajustarTexto, el, type No, type TextoAjustado } from '../../renderizadores/html/index.ts'

export const MARGEM = 72
/** Em uma miniatura de 300 px de largura, 52 px viram 13 px. */
const TITULO_MINIMO = 52

export interface ContextoTemplate<Dados> {
  dados: Dados
  tema: Tema
  cores: Paleta
  tamanho: Tamanho
}

// Caracteres que as fontes do repositório sabem desenhar.
const CARACTERES = /^[\u0020-\u007E\u00A0-\u00FF–—‘’“”•…€]*$/u

export const texto = (maximo: number) =>
  z
    .string()
    .normalize('NFC')
    .trim()
    .min(1, 'não pode ficar vazio.')
    .max(maximo, `passa do limite de ${maximo} caracteres.`)
    .regex(CARACTERES, 'tem caractere que a fonte não desenha, como emoji.')

export const camposComuns = {
  titulo: texto(45),
  subtitulo: texto(80).optional(),
  variacao: z.enum(['escura', 'clara']).default('escura'),
}

export async function ajustarTitulo(
  titulo: string,
  tema: Tema,
  area: { largura: number; altura: number; maximo: number },
): Promise<TextoAjustado> {
  const ajustado = await ajustarTexto(titulo, {
    ...area,
    fonte: tema.fontes.titulo,
    minimo: TITULO_MINIMO,
    entrelinha: ENTRELINHA_TITULO,
    espacamento: ESPACAMENTO_TITULO,
  })
  return ajustado ?? naoCabe('titulo', 'Encurte o texto ou troque as palavras mais longas.')
}

export const ENTRELINHA_TITULO = 1.1
export const ESPACAMENTO_TITULO = 0

function naoCabe(campo: string, dica: string): never {
  throw new ErroPedido([{ campo: `dados.${campo}`, motivo: `não cabe no espaço do template. ${dica}` }])
}

const RODAPE = 64

/** Subtítulo à esquerda e marca à direita, no pé do banner. */
export async function rodape(
  subtitulo: string | undefined,
  { tema, cores }: { tema: Tema; cores: Paleta },
): Promise<No> {
  const { corpo } = tema.fontes
  const filhos: No[] = []

  if (subtitulo) {
    const ajustado = await ajustarTexto(subtitulo, {
      fonte: corpo,
      largura: 740,
      altura: RODAPE + 12,
      maximo: 32,
      minimo: 26,
      entrelinha: 1.3,
    })
    if (!ajustado) naoCabe('subtitulo', 'Encurte o texto.')
    filhos.push(
      el(
        'div',
        {
          display: 'flex',
          flexDirection: 'column',
          fontFamily: corpo.familia,
          fontWeight: corpo.peso,
          fontSize: ajustado.tamanho,
          lineHeight: 1.3,
          color: cores.textoSuave,
        },
        ajustado.linhas.map((linha) => el('div', { display: 'flex', whiteSpace: 'pre' }, linha)),
      ),
    )
  }

  filhos.push(await marca(tema, cores))
  return el(
    'div',
    {
      display: 'flex',
      justifyContent: subtitulo ? 'space-between' : 'flex-start',
      alignItems: 'flex-end',
      minHeight: RODAPE,
    },
    filhos,
  )
}

async function marca(tema: Tema, cores: Paleta): Promise<No> {
  const { titulo } = tema.fontes
  const filhos: No[] = []
  if (tema.logo) {
    const src = `data:image/png;base64,${(await readFile(tema.logo)).toString('base64')}`
    // Placa branca: o logo tem traços pretos, que sumiriam no fundo escuro.
    filhos.push(
      el(
        'div',
        {
          display: 'flex',
          width: RODAPE,
          height: RODAPE,
          borderRadius: 14,
          overflow: 'hidden',
          backgroundColor: '#ffffff',
        },
        el('img', { width: RODAPE, height: RODAPE }, undefined, { src, width: RODAPE, height: RODAPE }),
      ),
    )
  }
  filhos.push(
    el(
      'div',
      {
        display: 'flex',
        whiteSpace: 'pre',
        fontFamily: titulo.familia,
        fontWeight: titulo.peso,
        fontSize: 30,
        letterSpacing: -0.6,
        color: cores.texto,
      },
      tema.nome,
    ),
  )
  return el('div', { display: 'flex', alignItems: 'center', gap: 16, height: RODAPE }, filhos)
}
