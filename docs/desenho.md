# Desenho do Modo Dev Ateliê Arte

Aprovado em 29/12/2026.

## Objetivo

Gerar imagens a partir de um JSON, sem IA de geração de imagem. A IA escreve a descrição e o motor desenha. O primeiro uso são banners de blog; outros projetos usarão o mesmo motor para outros tipos de imagem.

## Regras

- O repositório não depende de nenhum outro projeto.
- O núcleo não conhece blog, artigo nem banner.
- Um tipo novo de imagem entra como receita, sem mudar `src/nucleo/`.
- O mesmo JSON na mesma versão gera os mesmos bytes: dependências travadas, fontes no repositório, nenhuma leitura de data, sorteio, rede ou fontes do sistema.

## Peças

| Peça | Papel |
|---|---|
| `src/nucleo/` | Valida o pedido, acha a receita, chama o renderizador e devolve o arquivo |
| `src/renderizadores/` | Transformam uma entrada própria em arquivo |
| `src/receitas/` | Schema, tamanhos, templates e exemplos de cada tipo de imagem |
| `src/temas/` | Cores, fontes, logo e idioma de cada marca |
| `src/padrao.ts` | Lista o que vem instalado |
| `src/cli.ts` | Comando de terminal |

Cada receita aponta para o seu renderizador. O núcleo só repassa o que `montar` devolve, sem olhar o conteúdo.

## Abordagens avaliadas

- **Satori + resvg (escolhida):** leve, sem navegador, texto convertido em curvas. Aceita só parte do CSS.
- **Playwright/Chromium:** CSS completo, mas pesado, e o texto pode variar entre sistemas.

## Decisões

- Banner só em 1200×630 por enquanto.
- Título de até 45 caracteres. A fonte diminui até 52 px; se não couber, dá erro.
- `destaque` é obrigatório no template `tipografico` e precisa aparecer no título.
- Campo desconhecido é erro, para pegar digitação errada.
- Template `chamada` (etapa 3): segue o estilo dos banners que já existiam no Modo Dev, com selo, ondas e painéis luminosos. Só existe na variação escura. Objetos 3D realistas ficam fora; pediriam outro renderizador ou imagens prontas.
- Os contratos de tema ganharam `borda`, `destaqueClaro`, a fonte `impacto` e a `placa` do logo. O motor não mudou.

## Fora do escopo

API HTTP, integração com admin e blogs, upload, banco de dados, painel web, outros renderizadores e receitas.
