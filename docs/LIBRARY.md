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

### Cenários (fundo animado atrás do vídeo)

Enquanto duram, o rosto se encaixa num quadro (`video`: `cartao`, `metade`, `circulo` ou `oculto`).
Dois cenários emendados levam o vídeo de um encaixe ao outro (`src/project/frame.ts`).

| type | quando usar |
|---|---|
| `sceneRays` | abertura e anúncio |
| `sceneTunnel` | apresentar uma ferramenta |
| `sceneCode` | programação, IA, automação |
| `sceneOrbit` | nomes de ferramentas em volta de você |
| `sceneBlocks` | design e biblioteca de componentes |
| `sceneEditTrack` | vídeo e edição |
| `sceneMarquee` | palavra de ordem em letreiro |
| `sceneAurora` | trecho calmo ou sério |
| `scenePlace` | situar a fala num lugar de verdade (escritório, café, estúdio) |

#### Lugares do `scenePlace` (`public/scenes`)

Recortes de panorâmicas 360° do [Poly Haven](https://polyhaven.com/license), licença **CC0**: uso comercial livre,
sem exigir crédito. Gerados por `scripts/make-places.py`, que guarda a direção e a inclinação de cada um. Baixadas em 15/12/2026.

| `location` | original |
|---|---|
| `escritorio` | [poly_haven_studio](https://polyhaven.com/a/poly_haven_studio) |
| `escritorio-verde` | [photo_studio_loft_hall](https://polyhaven.com/a/photo_studio_loft_hall) |
| `home-office` | [hotel_room](https://polyhaven.com/a/hotel_room) |
| `cafe` | [comfy_cafe](https://polyhaven.com/a/comfy_cafe) |
| `loft-claro` | [brown_photostudio_02](https://polyhaven.com/a/brown_photostudio_02) |
| `lounge` | [wooden_lounge](https://polyhaven.com/a/wooden_lounge) |
| `bar-azul` | [colorful_studio](https://polyhaven.com/a/colorful_studio) |
| `estudio-neon`, `estudio-escuro` | [neon_photostudio](https://polyhaven.com/a/neon_photostudio) |
| `estudio-tv` | [tv_studio](https://polyhaven.com/a/tv_studio) |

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
