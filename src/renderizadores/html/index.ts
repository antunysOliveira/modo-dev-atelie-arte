import { Resvg } from '@resvg/resvg-js'
import type { Fonte, Renderizador } from '../../nucleo/contratos.ts'
import type { No } from './no.ts'
import { paraSvg } from './svg.ts'

export { el, type Estilo, type No } from './no.ts'
export { ajustarTexto, medir, type TextoAjustado } from './texto.ts'

export interface EntradaHtml {
  arvore: No
  fontes: readonly Fonte[]
  idioma: string
}

/** HTML/CSS para PNG: o Satori faz o layout em SVG e o resvg pinta os pixels. */
export const renderizadorHtml: Renderizador<EntradaHtml> = {
  id: 'html',
  async renderizar({ arvore, fontes, idioma }, { largura, altura }) {
    const svg = await paraSvg(arvore, fontes, { width: largura, height: altura }, idioma)
    // O texto já chega em curvas; fontes do sistema fariam a imagem mudar entre máquinas.
    const png = new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng()
    return { bytes: png, mime: 'image/png', extensao: 'png' }
  },
}
