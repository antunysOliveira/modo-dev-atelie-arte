export type Estilo = Record<string, string | number>

/** Elemento no formato que o Satori lê. */
export interface No {
  type: string
  props: { style?: Estilo; children?: Filho | Filho[]; [atributo: string]: unknown }
}

type Filho = No | string

export function el(
  type: string,
  style: Estilo,
  children?: Filho | Filho[],
  atributos: Record<string, unknown> = {},
): No {
  return { type, props: { ...atributos, style, ...(children !== undefined && { children }) } }
}
