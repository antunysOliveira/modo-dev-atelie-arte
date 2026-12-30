# Modo Dev Ateliê Arte

Motor que gera imagens a partir de uma descrição em JSON, sem IA de geração de imagem. A IA (ou você) escreve o JSON; o motor valida e desenha. O mesmo JSON, na mesma versão, gera sempre a mesma imagem.

![Exemplos dos templates](docs/exemplos.png)

## Começar

Precisa do Node 22.18 ou mais novo.

```sh
git clone https://github.com/antunysOliveira/modo-dev-atelie-arte.git
cd modo-dev-atelie-arte
npm install
npm run atelie -- gerar src/receitas/banner-blog/exemplos/terminal.json --saida saida/terminal.png
```

Há um exemplo de cada template em [`src/receitas/banner-blog/exemplos`](src/receitas/banner-blog/exemplos).

## Usar em outro projeto

```sh
npm install github:antunysOliveira/modo-dev-atelie-arte
```

Pelo terminal:

```sh
npx atelie gerar pedido.json --saida banner.png
```

Pelo código:

<!-- teste: biblioteca.ts -->
```ts
import { writeFile } from 'node:fs/promises'
import { criarMotor, ErroPedido, receitas, temas } from 'modo-dev-atelie-arte'

const motor = criarMotor({ receitas, temas })

try {
  const imagem = await motor.gerar({
    receita: 'banner-blog',
    tema: 'mododev',
    tamanho: { largura: 1200, altura: 630 },
    dados: { template: 'icone', titulo: 'O que é RAG?', icone: 'search' },
  })
  await writeFile('banner.png', imagem.bytes)
} catch (erro) {
  if (!(erro instanceof ErroPedido)) throw erro
  // [{ campo: 'dados.icone', motivo: '"serch" não existe. Você quis dizer "search"?' }]
  console.error(erro.problemas)
}
```

## O pedido

| Campo | O que é |
|---|---|
| `receita` | Tipo de imagem. Hoje: `banner-blog` |
| `tema` | Marca: `mododev`, `health-insurance` ou `auto-insurance` |
| `tamanho` | `{ "largura": 1200, "altura": 630 }`, o único aceito por `banner-blog` |
| `dados` | Conteúdo. Os campos dependem da receita |

### Dados da receita `banner-blog`

| Campo | Regra | terminal | tipografico | icone | geometrico | chamada |
|---|---|---|---|---|---|---|
| `titulo` | até 45 caracteres | sim | sim | sim | sim | sim |
| `subtitulo` | até 80 caracteres | opcional | opcional | opcional | opcional | opcional |
| `variacao` | `escura` ou `clara` | escura* | escura* | clara* | escura* | só escura |
| `icone` | nome em [lucide.dev/icons](https://lucide.dev/icons) | opcional | não | sim | sim | sim |
| `destaque` | uma palavra do título, igual | não | sim | não | não | não |
| `comando` | até 22 caracteres | opcional | não | não | não | não |
| `selo` | até 12 caracteres | não | não | não | não | sim |
| `paineis` | 1 ou 2 textos de até 24 caracteres | não | não | não | não | opcional |

\* valor usado quando o campo não aparece. "Sim" é obrigatório; "não" gera erro se aparecer.

Texto que não cabe gera erro; o motor nunca corta. Emoji também gera erro, porque as fontes não têm esses desenhos.

## Guia para uma IA montar o JSON

Copie este bloco para as instruções da IA:

```text
Você monta pedidos em JSON para um gerador de banners. Responda só com o JSON, sem comentários.

Formato:
{"receita":"banner-blog","tema":"...","tamanho":{"largura":1200,"altura":630},"dados":{...}}

tema: mododev (tecnologia, em português), health-insurance (seguro de saúde, em inglês) ou auto-insurance (seguro de carro, em inglês). Escreva os textos no idioma do tema.

dados.template, escolha um:
- terminal: tutorial de código ou ferramenta. Opcionais: icone, comando (até 22 caracteres).
- tipografico: opinião ou pergunta. Obrigatório: destaque, uma única palavra copiada do título, sem pontuação.
- icone: conceito ou comparação simples. Obrigatório: icone.
- geometrico: guia ou explicação. Obrigatório: icone.
- chamada: ferramenta grátis ou promoção. Obrigatórios: selo (até 12 caracteres, como "Grátis") e icone. Opcional: paineis, lista com 1 ou 2 textos de até 24 caracteres. Com 2, o icone fica entre eles; use "arrow-down" ou "refresh-cw".

Todos têm: titulo (obrigatório, até 45 caracteres), subtitulo (opcional, até 80) e variacao ("escura" ou "clara"; chamada só aceita "escura").

Regras:
- Não use campos que o template não lista.
- icone é um nome do Lucide em minúsculas com hífen, como "terminal", "shield-plus", "car".
- Sem emoji. Prefira palavras curtas: o texto que não cabe é recusado.
- Se receber um erro "campo: motivo", corrija só esse campo e devolva o JSON inteiro.
```

## Criar um tema

Um tema guarda a identidade da marca. Em outro projeto, passe o seu junto com os que já existem:

<!-- teste: tema.ts -->
```ts
import { writeFile } from 'node:fs/promises'
import { criarMotor, fontesPadrao, receitas, temas, type Tema } from 'modo-dev-atelie-arte'

const minhaMarca: Tema = {
  id: 'minha-marca',
  nome: 'Minha Marca',
  idioma: 'pt-BR',
  cores: {
    escura: {
      fundo: '#0f0d14',
      superficie: '#1b1724',
      borda: '#322b42',
      texto: '#f4f2f8',
      textoSuave: '#a49db3',
      destaque: '#b18cff',
      destaqueClaro: '#d9a6ff',
    },
    clara: {
      fundo: '#f5f3f9',
      superficie: '#ffffff',
      borda: '#d8d1e6',
      texto: '#0f0d14',
      textoSuave: '#5a5368',
      destaque: '#6a35c9',
      destaqueClaro: '#b18cff',
    },
  },
  fontes: fontesPadrao,
  // logo: { arquivo: new URL('./logo.png', import.meta.url), placa: '#ffffff' },
}

const motor = criarMotor({ receitas, temas: [...temas, minhaMarca] })
const imagem = await motor.gerar({
  receita: 'banner-blog',
  tema: 'minha-marca',
  tamanho: { largura: 1200, altura: 630 },
  dados: { template: 'geometrico', titulo: 'Meu primeiro tema', icone: 'palette' },
})
await writeFile('tema.png', imagem.bytes)
```

- **Contraste:** `texto`, `textoSuave` e `destaque` precisam ser legíveis sobre `fundo`. Mire em 4,5:1 ou mais.
- **Logo:** PNG quadrado. Use `placa` se ele some no fundo escuro.
- **Outras fontes:** troque `fontesPadrao` por `{ familia, peso, arquivo }`, com um arquivo TTF, OTF, WOFF ou WOFF2 por peso. Fonte variável sai só no peso padrão.

Para o tema vir instalado, crie `src/temas/<id>.ts` e registre em [`src/padrao.ts`](src/padrao.ts). Os testes conferem o contraste sozinhos.

## Criar uma receita

Uma receita é um tipo de imagem: valida os dados e monta a entrada de um renderizador. Ela não exige mudança em `src/nucleo/`. Este exemplo cria um post quadrado:

<!-- teste: receita.ts -->
```ts
import { writeFile } from 'node:fs/promises'
import {
  ajustarTexto,
  criarMotor,
  el,
  type EntradaHtml,
  ErroPedido,
  type Receita,
  renderizadorHtml,
  temas,
} from 'modo-dev-atelie-arte'
import { z } from 'zod'

const schema = z.strictObject({ frase: z.string().min(1).max(80) })

const postQuadrado: Receita<z.output<typeof schema>, EntradaHtml> = {
  id: 'post-quadrado',
  schema,
  tamanhos: [{ largura: 1080, altura: 1080 }],
  usaTema: true,
  renderizador: renderizadorHtml,
  async montar({ dados, tema }) {
    const cores = tema.cores.escura
    const fonte = tema.fontes.titulo
    const texto = await ajustarTexto(dados.frase, {
      fonte, largura: 900, altura: 900, maximo: 160, minimo: 48, entrelinha: 1.15,
    })
    if (!texto) throw new ErroPedido([{ campo: 'dados.frase', motivo: 'não cabe na imagem.' }])

    return {
      fontes: [fonte],
      idioma: tema.idioma,
      arvore: el(
        'div',
        {
          display: 'flex', flexDirection: 'column', justifyContent: 'center',
          boxSizing: 'border-box', width: '100%', height: '100%', padding: 90,
          backgroundColor: cores.fundo, color: cores.texto,
          fontFamily: fonte.familia, fontWeight: fonte.peso,
          fontSize: texto.tamanho, lineHeight: 1.15,
        },
        texto.linhas.map((linha) => el('div', { display: 'flex', whiteSpace: 'pre' }, linha)),
      ),
    }
  },
}

const motor = criarMotor({ receitas: [postQuadrado], temas })
const imagem = await motor.gerar({
  receita: 'post-quadrado',
  tema: 'mododev',
  tamanho: { largura: 1080, altura: 1080 },
  dados: { frase: 'Código bom é código que alguém entende' },
})
await writeFile('post.png', imagem.bytes)
```

- **Zod:** a receita usa o Zod 4 (`npm install zod`).
- **CSS:** o renderizador HTML usa o [Satori](https://github.com/vercel/satori), que aceita parte do CSS. Declare `display: 'flex'` em todo elemento com filhos.
- **Mesma imagem sempre:** não use data, sorteio nem rede dentro de `montar`.
- **Outro jeito de desenhar:** um renderizador é só `{ id, renderizar(entrada, tamanho) }` e devolve `{ bytes, mime, extensao }`. Pixel art ou Blender entram assim, e a receita aponta para ele em `renderizador`.

O comando `atelie` só conhece o que está em `src/padrao.ts`. Receita ou tema criado em outro projeto funciona pelo código.

## Desenvolver

```sh
npm test         # testes; as imagens ficam em saida/testes
npm run tipos    # confere os tipos
npm run build    # compila para dist/
```

O desenho e as decisões do projeto estão em [`docs/desenho.md`](docs/desenho.md).

## Licenças de terceiros

Fontes Sora, Manrope e JetBrains Mono: SIL Open Font License, com os textos em [`fontes/`](fontes). Ícones: [Lucide](https://lucide.dev), licença ISC. Os logos em `logos/` são das respectivas marcas.
