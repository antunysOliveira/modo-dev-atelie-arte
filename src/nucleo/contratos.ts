import type { ZodType } from 'zod'

export interface Tamanho {
  largura: number
  altura: number
}

export interface Arquivo {
  bytes: Uint8Array
  mime: string
  /** Sem ponto: "png". */
  extensao: string
}

/** Transforma uma entrada própria em arquivo. Não conhece receitas nem temas. */
export interface Renderizador<Entrada> {
  id: string
  renderizar(entrada: Entrada, tamanho: Tamanho): Promise<Arquivo>
}

export interface Fonte {
  familia: string
  peso: 400 | 500 | 600 | 700 | 800
  arquivo: URL
}

export interface Paleta {
  fundo: string
  superficie: string
  borda: string
  texto: string
  textoSuave: string
  destaque: string
  /** Tom mais claro do destaque, para gradientes. */
  destaqueClaro: string
}

/** Identidade de uma marca. */
export interface Tema {
  id: string
  nome: string
  /** Código BCP 47, como "pt-BR". */
  idioma: string
  cores: { escura: Paleta; clara: Paleta }
  /** `impacto` é a mais pesada, para chamadas. */
  fontes: { titulo: Fonte; impacto: Fonte; corpo: Fonte; mono: Fonte }
  /** PNG quadrado. Sem ele, a receita usa só o nome. `placa` é a cor de fundo, para logo que some no escuro. */
  logo?: { arquivo: URL; placa?: string }
}

interface ReceitaBase<Dados, Entrada> {
  id: string
  schema: ZodType<Dados>
  tamanhos: readonly Tamanho[]
  renderizador: Renderizador<Entrada>
}

interface ReceitaComTema<Dados, Entrada> extends ReceitaBase<Dados, Entrada> {
  usaTema: true
  montar(ctx: { dados: Dados; tamanho: Tamanho; tema: Tema }): Promise<Entrada>
}

interface ReceitaSemTema<Dados, Entrada> extends ReceitaBase<Dados, Entrada> {
  usaTema: false
  montar(ctx: { dados: Dados; tamanho: Tamanho }): Promise<Entrada>
}

/** Um tipo de imagem. */
export type Receita<Dados, Entrada> =
  | ReceitaComTema<Dados, Entrada>
  | ReceitaSemTema<Dados, Entrada>

// O núcleo guarda receitas de tipos diferentes na mesma lista e nunca lê os dados delas.
export type ReceitaQualquer = Receita<any, any>
