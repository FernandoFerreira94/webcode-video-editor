# Biblioteca de motion (v0.1)

Tudo feito por nós, em código, lendo cores e fontes do guia de estilo (`src/library/core/tokens.ts`).
Presets de estilo: `webcode` (escuro, laranja + amarelo) e `clean` (claro, editorial).

## Elementos (`project.overlays[].type`)

| type | categoria | quando usar |
|---|---|---|
| `punchTitle` | texto | Palavra de impacto que bate na tela ("CORTADO!") |
| `serifAccent` | texto | Frase com destaque em itálico serifado ("Aí você joga *o bruto.*") |
| `typeOn` | texto | Caixa de chat/prompt sendo digitada |
| `counter` | gráfico | Número que conta até o valor (preço, %, quantidade) |
| `barChart` | gráfico | Comparação em barras, antes/depois |
| `drawShape` | gráfico | Rabisco desenhado: círculo, sublinhado, seta, check, X |
| `iconPop` | gráfico | Emoji/ícone que salta com anel de impacto |
| `listReveal` | gráfico | Lista item a item (passos, erros, benefícios) |
| `imageCard` | imagem | Imagem como cartão, tela cheia ou dentro de um celular |

Legenda dinâmica (`captions`): palavra a palavra, com a palavra falada em destaque e quebra automática
em pausas e pontuação.

## Transições (`project.transitions[].type`)

| type | efeito |
|---|---|
| `flash` | clarão no corte |
| `whipPan` | chicote lateral com desfoque de movimento |
| `zoomBlur` | zoom com desfoque e brilho |
| `colorWipe` | cortina diagonal na cor da marca |
| `iris` | círculo fecha e reabre |
| `glitch` | separação RGB + faixas de falha |
| `slideUp` | empurra para cima, próximo trecho entra por baixo |

## Câmera (`project.camera[].type`)

| type | efeito |
|---|---|
| `punchZoom` | zoom rápido no rosto para ênfase, segura e volta |
| `slowPush` | aproximação lenta contínua |
| `shake` | tremida curta de impacto |
| `tilt` | inclinação leve com zoom, câmera na mão |

## Sons (`public/sfx`, gerados por `npm run make-sfx`)

whoosh, whoosh-grave, pop, click, tick, impact, ding, riser, bass-drop, glitch, typing, swipe.
Cada elemento, transição e câmera tem um som padrão (campo `sfx` no registry), usado pelos sons automáticos.

## Próximos itens sugeridos

Kinetic type multi-linha, lower third (nome/cargo), split screen, contador regressivo/cronômetro,
mapa/rota, mockup de navegador, progresso, emoji rain, highlight de palavra na legenda com fundo,
SFX padrão por tipo de elemento.
