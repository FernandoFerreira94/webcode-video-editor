# Transições: escolher pelo sentido

A transição responde "o que mudou entre as duas cenas?". Se nada mudou, use corte seco.

| O que a fala faz | Primeira escolha | Outra opção |
|---|---|---|
| Entra no detalhe, toca num botão | `liquidDrop` com `x` e `y` no ponto tocado | `fastDive` |
| Aviso que vira tela, app que abre | `liquidPill` | `fastPhone` |
| Junta tudo num lugar só | `liquidMerge` | `spaceBlocks` |
| Muda de assunto com calma | `liquidWave` | `blurDip` |
| O problema some, humor, exagero | `liquidMelt` | `genieSuck` |
| Próximo item da lista | `liquidRibs`, `bendRoll` | `fastWhip`, `fastStack` |
| Passo seguinte, capítulo, história | `bendPage` | `curtain`, `doors` |
| Apresenta, inaugura, revela | `bendCloth` | `iris` |
| "Só que não", o outro lado | `bendTwist` | `fastFlip`, `fastCube` |
| Categorias, placar, antes e depois | `bendPrisms` | `blinds` |
| A grande virada, alcance, "o mundo mudou" | `bendGlobe` | `spaghetti` |

## Dose

- **Marcante, uma vez por vídeo:** `bendGlobe`, `liquidMelt`, `bendCloth`, `bendTwist`. As outras, até duas.
- **Uma família por vídeo.** Vidro líquido com vidro líquido, curva 3D com curva 3D. Misturar vira mostruário; `projects/demo-vidro-e-3d`
  mistura de propósito, porque é vitrine.
- Líquido precisa de tempo para ter peso: use a duração sugerida (0,9 a 1,3 s) e deixe cada cena pelo menos 1,5 s na tela.
- A janela inclui metade antes e metade depois do corte (`at`). Texto importante não pode cair nela.
- As duas cenas precisam ser diferentes em cor ou desenho. Entre duas telas parecidas, ninguém percebe a troca.
- Sem `punchZoom` ou outra câmera no mesmo instante.
- Com rosto na tela, prefira `liquidWave`, `liquidDrop` e `bendRoll`. O globo e a torção deformam a pessoa.

## Na música

`at` na batida forte. O som automático já põe o pico no corte. Em 128 bpm, um compasso dura 1,875 s: no máximo uma transição por compasso.

## Elementos de vidro líquido

- `liquidLens`: só por cima de tela, print ou produto. Mire o meio do detalhe. `pilula` para uma linha.
- `liquidSplit`: `morphAt` na palavra que abre a lista. Até 4 palavras por gota.
- `liquidIsland`: `y` de 0.12 a 0.16 com rosto; no centro só quando a cena é dela. Título de até 3 palavras quando houver `result`.
- `liquidText`: uma ou duas palavras. Sobre fundo claro, use `color: primary`; o gel branco some.
- `theme: liquido` no cartão: confira o texto num quadro pequeno. Com muita informação atrás, volte para `escuro`.
