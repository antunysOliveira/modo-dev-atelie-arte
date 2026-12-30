export interface Problema {
  /** Caminho do campo no pedido, como "dados.titulo". */
  campo: string
  motivo: string
}

/** Erro causado pelo pedido. Diz o campo e o motivo de cada problema. */
export class ErroPedido extends Error {
  readonly problemas: Problema[]

  constructor(problemas: Problema[]) {
    super(problemas.map((p) => `${p.campo}: ${p.motivo}`).join('\n'))
    this.name = 'ErroPedido'
    this.problemas = problemas
  }
}
