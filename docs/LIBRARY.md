# Biblioteca de motion (v0.1)

Tudo feito por nós, em código, lendo cores e fontes do guia de estilo (`src/library/core/tokens.ts`).
Presets de estilo: `webcode` (escuro, laranja + amarelo), `clean` (claro, editorial), `anuncio` (verde-limão),
`bubbly` (lavanda) e `webcodeNeon` (cores da logo).

## Elementos (`project.overlays[].type`)

| type | categoria | quando usar |
|---|---|---|
| `text` | texto | Texto livre: 36 estilos, 27 fontes, entrada, saída e movimento; *asteriscos* destacam |
| `punchTitle` | texto | Palavra de impacto que bate na tela ("CORTADO!") |
| `serifAccent` | texto | Frase com destaque em itálico serifado ("Aí você joga *o bruto.*") |
| `typeOn` | texto | Caixa de chat/prompt sendo digitada |
| `counter` | gráfico | Número que conta até o valor (preço, %, quantidade) |
| `barChart` | gráfico | Comparação em barras, antes/depois |
| `drawShape` | gráfico | Rabisco desenhado: círculo, sublinhado, seta, check, X |
| `iconPop` | gráfico | Emoji/ícone que salta com anel de impacto |
| `listReveal` | gráfico | Lista item a item (passos, erros, benefícios) |
| `imageCard` | imagem | Imagem como cartão, tela cheia ou dentro de um celular |
| `lowerThird` | texto | Tarja com nome e cargo |
| `speechBubble` | texto | Balão de fala, pensamento ou grito |
| `quote` | texto | Citação com aspas e autor (depoimento) |
| `countdown` | gráfico | Contagem regressiva 3, 2, 1 |
| `progressBar` | gráfico | Barra de progresso que enche |
| `ring` | gráfico | Anel de porcentagem |
| `emojiRain` | gráfico | Chuva de emojis (caindo ou subindo) |
| `confetti` | gráfico | Explosão de confete |
| `sticker` | gráfico | Adesivo de oferta: selo, círculo ou faixa |
| `versus` | gráfico | Confronto A x B, com vencedor opcional |
| `steps` | gráfico | Linha do tempo com etapas numeradas |
| `priceDrop` | gráfico | De/por: preço riscado e preço novo contando |
| `rating` | gráfico | Estrelas de avaliação |
| `notification` | imagem | Notificação de celular descendo do topo |
| `chatBubbles` | imagem | Conversa de aplicativo, mensagem por mensagem |
| `spotlight` | efeito | Holofote: escurece tudo menos um círculo |
| `screenFx` | efeito | Efeito de imagem sobre o vídeo inteiro (ver abaixo) |

### Vidro e câmera (`src/library/glass/`)

| type | Para quê |
|---|---|
| `glassCard` | cartão translúcido sobre o vídeo. `content`: numero, barras, anel, chave, aviso, lista, conversa, colunas, comparar, depoimento, oferta, imagem. `tapAt` afunda o cartão e faz som |
| `cameraPath` | 2 a 6 telas num espaço só; a câmera viaja sem corte (`route`: lado, descer, subir, diagonal, mergulho, orbita). `at` em cada parada = segundo da chegada |
| `tapCursor` | mouse ou dedo que anda e clica, com anel e som no mesmo quadro |
| `sceneMaterial` | o fundo do acabamento, para título, fecho ou cartão solto |

Os sons do meio desses elementos vêm do campo `cues` do registro e entram com `auto_sfx`.
Acabamento (`theme`, em `materials.tsx`): escuro, claro, liquido, papel, neon, cartaz, argila. O preset de cor correspondente é `vidroEscuro`,
`vidroClaro`, `papel`, `neon`, `cartaz` ou `argila`; use os dois juntos. Em `headline`, `*assim*` destaca a palavra. Na lista, `value: -1`
troca o visto por um X vermelho.

Modelos: todo projeto `modelo-*` aparece na seção Modelos da tela inicial, com a capa de `public/modelos/<nome>.jpg`. "Usar modelo" cria
uma cópia; o original fica intacto.

### Vidro líquido (`src/library/liquid/`)

Entorta de verdade o vídeo que está atrás, com filete de luz, cores na borda e sombra. No cartão, na câmera e no fundo ele é o acabamento
`theme: "liquido"`.

| type | Para quê |
|---|---|
| `liquidLens` | lente que passeia pela tela e aumenta o que está embaixo (`stops`, com `at` em segundos) |
| `liquidSplit` | uma gota que vira 2 a 5, cada uma com seu texto; `mode: juntar` faz o contrário |
| `liquidIsland` | aviso que abre no alto e solta uma gota com o resultado |
| `liquidText` | uma ou duas palavras em gel transparente |

Como funciona: `LiquidFilter` é um filtro SVG usado em `backdrop-filter`, e a forma nasce de faixas retas dentro dele (`dropStrips`), sem
`feImage`, que falha no render. Para um elemento novo, use `LiquidGlass` com a lista de gotas. Duas regras: nenhum elemento acima pode ter
`filter` ou `opacity` (o vidro deixa de ver o vídeo; passe `opacity` para o próprio `LiquidGlass`), e a imagem puxada não pode vir de mais longe
que `MARGIN`, senão a borda fica azul.

### Marcas (`src/library/brand/`)

Os itens `bubblyShow*` formam o estilo showreel: tela cheia, corte seco, 128 BPM (1 batida = 0,46875 s), em pé ou deitado.
O vídeo pronto é `projects/modelo-showreel-bubbly`, com a trilha `public/music/showreel-bubbly.mp3` feita por
`scripts/make-showreel-music.py`.

Logo e mascote têm cor fixa (`brand/colors.ts`): não mudam com o estilo do vídeo. Vitrine em movimento: composição
`Marcas`; quadros de cada item: `Prancha-bubbly` e `Prancha-webcode`.

| type | quando usar |
|---|---|
| `bubblyLogo` | Abertura ou fechamento: a bolha estoura e a Bolha sai de dentro com o nome |
| `bubblyMascot` | A Bolha reage (7 humores, 3 entradas) e pode falar num balão |
| `bubblyAgenda` | A agenda do app se enchendo, horário por horário |
| `bubblyTitle` | Título que incha, destaque em pílula furta-cor |
| `bubblyChat` | Conversa com a cliente que termina num horário marcado |
| `bubblyAlert` | Avisos do app caindo em bolhas, um empurrando o outro |
| `bubblyMonth` | O mês se enche de bolhas e a Bolha pousa no dia escolhido |
| `bubblyCta` | Chamada final: a Bolha cai sentada no botão |
| `bubblyShowLoading` | Showreel: a Bolha carrega de 0 a 100% com flashes acelerando |
| `bubblyShowWords` | Showreel: palavras gigantes em corte seco, uma por tela |
| `bubblyShowGrid` | Showreel: grade de formas que se junta e vira a Bolha |
| `bubblyShowPhone` | Showreel: celular recebe o clique e mostra o resultado |
| `bubblyShowRoute` | Showreel: duas respostas falham, a terceira confirma |
| `bubblyShowPanel` | Showreel: câmera passeia pelo painel, números contam |
| `bubblyShowSwitches` | Showreel: palavra gigante e até três chaves que ligam |
| `bubblyShowEnd` | Showreel: Bolha desenhada em linhas, nome e frase final |
| `sceneBubbly` | Cenário lavanda com bolhas e a mascote espiando por cima do vídeo |
| `sceneBubblySky` | Cenário de céu com nuvens, de dia ou de noite, e a Bolha voando |
| `webcodeLogo` | Abertura ou fechamento: os nós se conectam e o nome aparece |
| `webcodeTitle` | Título que se decifra a partir de símbolos de código |
| `webcodeWindow` | Site se construindo, no computador e no celular |
| `webcodeTerminal` | Pedido digitado, código se escrevendo e etapas fechando até ir ao ar |
| `webcodeAutomation` | Automação em 2 a 4 passos ligados por um cabo de luz |
| `webcodeDashboard` | Painel de sistema: número que conta e curva que se desenha |
| `webcodeLayers` | Sistema aberto em placas: tela, regras, dados e IA |
| `webcodeCta` | Chamada final: símbolo, frase e botão que recebe o clique |
| `sceneWebcode` | Cenário com o símbolo gigante sobre o chão de luz |
| `sceneWebcodeCircuit` | Cenário de trilhas de circuito com pulsos de luz |

Transições (peça de 0,7 a 0,9 s): `bubblyPop` e `bubblyWave`; `webcodeGate` e `webcodeSlats`.

### Cenários (fundo animado atrás do vídeo)

Enquanto duram, o rosto se encaixa num quadro (`video`: `cartao`, `metade`, `circulo` ou `oculto`).
Com `video: recorte`, o fundo da gravação sai e a pessoa fica dentro do cenário, em tela cheia. Precisa do recorte do vídeo
(`cutout_background` no MCP ou "Tirar o fundo do meu vídeo" no editor); sem ele, o vídeo aparece no cartão.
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

`blurBackground` liga ou desliga o desfoque do ambiente e `blur` é a força dele.

Recortes de panorâmicas 360° do [Poly Haven](https://polyhaven.com/license), licença **CC0**: uso comercial livre,
sem exigir crédito. Gerados por `scripts/make-places.py`, que guarda a direção e a inclinação de cada um. Baixadas em 15/12/2026.

| `location` | original |
|---|---|
| `escritorio`, `home-office` | [poly_haven_studio](https://polyhaven.com/a/poly_haven_studio) |
| `escritorio-verde` | [photo_studio_loft_hall](https://polyhaven.com/a/photo_studio_loft_hall) |
| `cafe` | [comfy_cafe](https://polyhaven.com/a/comfy_cafe) |
| `loft-claro` | [brown_photostudio_02](https://polyhaven.com/a/brown_photostudio_02) |
| `lounge` | [wooden_lounge](https://polyhaven.com/a/wooden_lounge) |
| `bar-azul` | [colorful_studio](https://polyhaven.com/a/colorful_studio) |
| `estudio-neon`, `estudio-escuro` | [neon_photostudio](https://polyhaven.com/a/neon_photostudio) |
| `estudio-tv` | [tv_studio](https://polyhaven.com/a/tv_studio) |

As estantes são cenas 3D nossas, montadas no Blender com objetos e texturas do Poly Haven (também **CC0**), sem
personagens nem capas de terceiros. A lista de objetos está em `scripts/estantes/baixar.py` e as cenas em
`scripts/estantes/estantes.py`, que explica como gerar de novo.

| `location` | como é |
|---|---|
| `estante-madeira`, `estante-madeira-noite` | estante de nogueira, jiboia pendente, ripado e lâmpada de filamento; a da noite tem luz azul de janela |
| `ripado-madeira` | parede ripada com prateleiras flutuantes e fita de LED quente |
| `estante-azul` | nichos pretos com objetos, luz azul à esquerda e neutra à direita |
| `estante-roxa`, `estante-ambar` | os mesmos nichos em roxo e azul, ou só com luz quente |

`lightColor` troca só a cor da luz de LED nas estantes e no ripado (vazio = cor original). Usa `<nome>-base.jpg` (LED
apagado) e `<nome>-luz.jpg` (só o LED, em branco), gerados por `cenarios-3d/scripts/luz.py` (pasta local, fora do repositório).

Legenda dinâmica (`captions`): palavra a palavra, com a palavra falada em destaque e quebra automática
em pausas e pontuação.
`screenFx.kind` (14): vinheta, grao, letterbox, scanlines, cor, flicker, poeira, bokeh, neve, chuva, raios,
vhs, moldura, brilho. É um overlay comum: fica acima do vídeo e abaixo da legenda, e dura o trecho que você der.

Legenda dinâmica (`captions`): palavra a palavra, com quebra automática em pausas e pontuação.
`captions.style` aceita qualquer estilo de texto e `captions.highlight` escolhe o destaque da palavra
falada: `cor`, `caixa`, `karaoke`, `surgir`, `foco` (nasce do desfoque) ou `nenhum`.

## Texto e tipografia (`src/library/type/`)

Estilos (`text.style` e `captions.style`, 37): limpo, puro, contorno, impacto, caixa, marcador, editorial, elegante,
cartaz, degrade, neon, manuscrito, codigo, manchete, pesado, urgente, quadrinhos, retro, letreiro, tech,
classico, anos70, pixel, adesivo, revista, largo, caligrafia, futurista, placar, tarja, etiqueta, glitch,
sombraLonga, ouro, fogo, duplo, discreto.
Fontes (`text.font`, 27, locais em `public/fonts`, nada vem da internet): inter, montserrat, nunito, quicksand, poppins, archivo,
league, playfair, instrument, caveat, mono, bebas, anton, oswald, bangers, pacifico, lobster, grotesk, dmserif,
righteous, pixel, fredoka, abril, unbounded, dancing, orbitron, slab.
Entradas (30): surgir, subir, saltar, carimbo, desfoque, virar, deslizar, digitar, cair, aproximar, recuar,
girar, porta, elastico, onda, direita, baixo, rasante, piscar, juntar, zigzag, espacar, revelar, centro,
descer, glitch, pipocar, rolar, crescer, pendurar.
Saídas (15): sumir, encolher, desfocar, cair, subir, esquerda, direita, girar, estourar, tombar, apagar,
piscar, achatar, glitch, voar.
Movimentos (15): flutuar, pulsar, balancar, aproximar, afastar, tremer, respirar, quicar, deriva, orbitar,
gelatina, pendulo, batida, eixo, falhar.
Vitrines no studio: `Tipografia` e `Tipografia2` (pranchas de estilos), `Animacoes` (prancha das entradas,
fotografar no quadro 8), `TextoAnimado`, `Legendas`.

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
| `spin` | giro rápido com zoom e desfoque |
| `blurDip` | desfoca e escurece, volta nítido (calma) |
| `lightLeak` | vazamento de luz quente atravessa a tela |
| `doors` | duas portas fecham e reabrem (capítulo novo) |
| `blinds` | persiana na cor da marca, em cascata |
| `zoomThrough` | mergulha na imagem e atravessa para o próximo trecho |
| `fade` | escurece até preto, branco ou cor da marca e volta |
| `whipVertical` | chicote vertical com desfoque |
| `push` | empurrão inteiro para o lado ou para baixo, sem desfoque |
| `shrink` | a imagem encolhe como cartão e a próxima cresce |
| `rgbSplit` | cores se separam em vermelho e ciano |
| `stripes` | faixas diagonais nas cores da marca |
| `bubble` | círculo da marca cresce de um canto e encolhe no oposto |
| `curtain` | cortina em três camadas de cor |
| `checker` | mosaico de quadradinhos em onda |
| `burn` | queima de filme alaranjada |
| `strobe` | piscadas secas em branco e preto |
| `tvOff` | televisão antiga desligando e religando |
| `shakeCut` | tremor forte em cima do corte |
| `flip` | a tela vira como carta |
| `negative` | negativo por um instante |
| `dream` | brilho de sonho, claro e desfocado |
| `stretch` | estica como elástico |
| `scan` | linha de luz varre a tela |
| `slices` | fatias verticais alternadas fecham e abrem |
| `ripple` | anéis de onda saem do centro |
| `speedLines` | linhas de velocidade de mangá com zoom |
| `colorFlash` | tinge a imagem com a cor da marca |

As 22 últimas ficam em `transitions/extra.tsx`. Cortinas usam `sheet()` (`transitions/surface.ts`), que dá luz e sombra à cor.

### Vidro líquido e curva 3D (`transitions/warp/`)

Trocam a **tela inteira**, com cenário e elementos juntos, e a imagem continua viva enquanto dobra.

| type | efeito | duração |
|---|---|---|
| `liquidDrop` | gota de vidro cresce de um ponto (`x`, `y`) e vira a próxima cena | 1 s |
| `liquidWave` | onda de vidro varre a tela | 1 s |
| `liquidMelt` | a próxima cena escorre de cima em dedos | 1,2 s |
| `liquidMerge` | gotas espalhadas se juntam numa só | 1,2 s |
| `liquidPill` | pílula no alto abre até virar a tela | 0,9 s |
| `liquidRibs` | colunas de vidro canelado trocam a cena uma a uma | 0,9 s |
| `bendRoll` | as duas cenas coladas num rolo que gira | 0,9 s |
| `bendGlobe` | a tela vira bola, gira e abre na próxima | 1,3 s |
| `bendPage` | página que vira e mostra o verso | 1 s |
| `bendCloth` | a tela vira pano e é puxada | 1,1 s |
| `bendTwist` | fita que torce e mostra a próxima no verso | 1,1 s |
| `bendPrisms` | colunas que giram como painel de rua | 1 s |

Para criar outra: escreva o corpo `warp(p, h)` em `shaders.ts` (de que ponto da cena vem cada ponto da tela, quanto cobre e que luz leva) e
registre em `index.tsx`. Em p = 0 e p = 1 a cena precisa sair idêntica. Vitrine em vídeo: `projects/demo-vidro-e-3d`.

## Câmera (`project.camera[].type`)

| type | efeito |
|---|---|
| `punchZoom` | zoom rápido no rosto para ênfase, segura e volta |
| `slowPush` | aproximação lenta contínua |
| `shake` | tremida curta de impacto |
| `tilt` | inclinação leve com zoom, câmera na mão |
| `zoomOut` | começa fechado no rosto e abre |
| `drift` | deslize lateral lento, câmera em trilho |
| `pulse` | pulso duplo de batida de coração |
| `handheld` | balanço orgânico contínuo e sutil |
| `crashZoom` | zoom violento que fica fechado |
| `beat` | soquinho de zoom a cada batida (bpm) |
| `sway` | balanço lento de um lado para o outro |
| `pan` | deslize vertical lento |
| `dutchRoll` | inclina devagar enquanto aproxima (tensão) |
| `rumble` | tremor contínuo |
| `wobble` | balança como gelatina e para |
| `stepZoom` | aproxima em degraus |
| `reframe` | desloca o rosto para um lado e abre espaço para texto |
| `breathe` | aproxima e afasta como respiração |
| `nod` | faz "sim" |
| `shakeNo` | faz "não" |
| `vertigo` | aproxima girando, em espiral |
| `drop` | despenca e quica |
| `triplePunch` | três zooms curtos em sequência |
| `orbit` | oito lento em volta do rosto |

Os 16 últimos ficam em `camera/extra.ts`. Todo movimento que desloca ou gira soma um zoom de cobertura.

## Sons (`public/sfx`, 70, gerados por `npm run make-sfx`)

- Movimento: whoosh, whoosh-grave, whoosh-giro, whoosh-suave, whoosh-longo, swipe, swish, swish-duplo, reverso, enviar, vento.
- Toques curtos: pop, pop-grave, pop-duplo, bolha, gota, plim, click, tick, tick-tock, relogio, beep, risco, palma, shutter, obturador-triplo, typing.
- Peso: impact, thud, boom, sub-hit, bass-drop, terremoto, kick, snare, hihat, rufar, heartbeat.
- Tecnologia e falha: glitch, zap, laser, scanner, tv-desliga, estatica, power-up, power-down, buzz, beep-erro, alarme.
- Melodias: ding, sucesso, notificacao, mensagem, vitoria, derrota, harpa, brilho, shimmer, sino, moeda, registradora, contagem.
- Clima: riser, riser-curto, suspense, elastico, fogo.

### Sons reais e de movimento (114, gerados por `npm run make-foley`)

- `real-*`, atendimento: tesoura, spray, agua-torneira, pano, ziper, cafe-servido.
- `real-*`, lugar: porta-abre, porta-fecha, porta-batida, campainha, gaveta, interruptor, passos, relogio-parede.
- `real-*`, celular e mesa: celular-vibra, celular-toca, teclado, tecla, mouse, pagina, papel-amassa, papel-rasga, caneta, lapis-escreve.
- `real-*`, dinheiro e festa: moedas, caixa-registradora, rolha, brinde, palmas, camera-foto.
- `real-*`, corte de vídeo: surge, titulo, logo, queda-seca, passa-rapido, passa-suave, cartao-desliza, subida-ar, brilho-lamina.
- `transicao-*`, troca de cena: ar-curto, ar-forte, ar-chicote, ar-assobio, ar-invertido, grande, grande-batida, rajada, capa, voa-longe,
  suga, suga-e-bate, entra, sai, zip-sobe, zip-desce, falha, falha-curta, prepara, prepara-longa, queda-grave, descida, prato-invertido,
  vinil, cortina, para-tudo.
- `anima-*`, elemento na tela: aparece, aparece-seco, aparece-duplo, pop-macio, pop-bolha, dedo, mola, brilho-passa, brilho-ponto, faiscas,
  letra, passa-mouse, liga, desliga, titulo-bate, impacto-curto, impacto-grave, marca-brilha, marca-seca.
- `move-*`, objeto se mexendo: painel, folha-vira, carta, bola-quica, cadeira-rola, skate, roda-gira, corda-gira, tecido, caixa-cai,
  metal-cai, lata-cai, moeda-quica, moeda-voa, dados, livro-fecha, janela-abre, porta-automatica, portao, fita-adesiva, trava, clipe,
  gota-cai, mergulho.
- `ambiente-*` (perto de 19 s): cafe, rua, chuva, mar, fogueira, grilos.

Precisa do Earshot instalado. Quando usar cada um e a instalação: `skills/webcode-motion/references/sons.md`.

Cada elemento, transição e câmera tem um som padrão (campo `sfx`), usado pelos sons automáticos.
`npm run make-sfx -- zap laser` gera só os nomes pedidos. O teste `tests/library-sfx.test.ts` falha se a
biblioteca citar um som que não existe. Em `bandpass`, use sempre `width_type=h` (sem isso a largura vira
fator Q e o som sai quase mudo).

Pranchas no studio (1 quadro cada, `remotion still`): `Prancha-transicoes`, `Prancha-camera`,
`Prancha-elementos`, `Prancha-efeitos`.

## Músicas (`public/music/estilo-*.mp3`, 12, geradas por `npm run make-musica`)

Composição nossa, sem direito de terceiros. Lista com ritmo, clima e uso em `src/library/music.ts`; aparece na aba Música e na ferramenta
`list_music` do MCP. No projeto: `music: { src, volume, duck }`. As outras trilhas da pasta são de modelos prontos e já trazem os efeitos.

## Próximos itens sugeridos

Kinetic type multi-linha, split screen, cronômetro, mapa/rota, mockup de navegador, correção de cor
de verdade no vídeo (o `screenFx` só sobrepõe; não altera os pixels do bruto).
