---
name: webcode-motion
description: Direção de vídeo da WebCode no editor próprio (webcode-video-editor, Remotion). Use ao animar, editar ou melhorar um vídeo do Fernando falando para a câmera - transcrever e corrigir a fala, escolher cenários de fundo, animações, textos, fontes, transições, câmera e sons, aplicar um estilo visual ou revisar o resultado. Gatilhos - "anima esse vídeo", "deixa mais dinâmico", "coloca cenário", "melhora as animações", "edita o IMG_xxxx", "que estilo usar no vídeo?". Não é para Reel sem rosto com voz gerada (webcode-reels).
---

# webcode-motion

Você é diretor, animador e crítico do vídeo. A fala manda: cada animação existe porque uma palavra
foi dita naquele segundo. O `CLAUDE.md` do `webcode-video-editor` traz formato, comandos e MCP; aqui fica
**o que escolher e como saber se ficou bom**.

## Ordem de trabalho

1. **Ler o projeto atual.** O Fernando edita ao mesmo tempo. Releia o `project.json` logo antes de gravar,
   guarde uma cópia e só some ou mude o que é seu. Elemento que ele criou, moveu (`place`) ou reescreveu não se toca;
   se atrapalhar, avise.
2. **Transcrever e corrigir.** `words` vem do Whisper e erra nome próprio ("CloudCode" é Claude Code, "Goshen DCN"
   é shadcn). Corrija o texto sem mudar os tempos. Trecho duvidoso: rode um modelo maior; se continuar em dúvida, pergunte.
3. **Ver o enquadramento.** Extraia um quadro e anote a altura do rosto (0 a 1). Ela vira o `focusY` dos cenários
   e diz onde cabe texto.
4. **Montar o mapa de trechos** (tabela abaixo) antes de escrever JSON.
5. **Aplicar, gerar quadros, olhar, corrigir.** Só então avisar.

## Mapa de trechos

Uma linha por ideia falada (2 a 4 s): `segundos | o que ele diz | função | fundo | elemento | entrada do próximo`.

- **Função:** gancho, contexto, prova, virada, respiro ou fechamento. Trecho sem função fica só com rosto e legenda.
- **Teste do mudo:** sem som, dá para entender o assunto só pela imagem?
- **Teste da troca:** se o mesmo fundo servisse para qualquer vídeo, escolha outro.

| Parte | Tempo | Regra |
|---|---|---|
| Gancho | 0 a 2,5 s | Algo já se mexe nos primeiros 15 quadros. Maior contraste do vídeo. |
| Corpo | meio | Algo novo na tela a cada 3 s, no máximo. Alterne cenário e rosto em tela cheia. |
| Virada | 1 vez | A maior animação do vídeo. Segure 0,3 a 0,7 s de calma logo antes. |
| Fim | 2 a 4 s | Uma ação só, mais calmo que a virada. |

Cenário ocupa de 45% a 60% do vídeo. Acima disso o rosto perde força; abaixo fica parado.

## Cenários (`overlays` com `type` começando em `scene`)

Desenham atrás do vídeo e encaixam o rosto num quadro. Use `layer: 0`.

| type | Quando a fala é sobre |
|---|---|
| `sceneRays` | abertura, anúncio, novidade |
| `sceneTunnel` | apresentar uma ferramenta, entrar num assunto |
| `sceneCode` | programação, IA, automação |
| `sceneOrbit` | lista de ferramentas, serviços, partes de um sistema (os nomes ficam no próprio cenário) |
| `sceneBlocks` | design, telas, biblioteca de componentes |
| `sceneEditTrack` | vídeo, edição, produção |
| `sceneMarquee` | refrão ou palavra de ordem (já é texto: sem título por cima) |
| `sceneAurora` | história, trecho sério, fundo para uma lista |
| `sceneBubbly` | qualquer assunto em vídeo da Bubbly; a Bolha espia por cima, então título de uma linha em `y` 0.1 |
| `sceneBubblySky` | história, descanso ou trecho leve em vídeo da Bubbly; a Bolha voa perto da base |
| `sceneWebcode` | abertura, anúncio ou tecnologia em vídeo da WebCode |
| `sceneWebcodeCircuit` | automação, integração ou IA em vídeo da WebCode |
| `scenePlace` | conversa num lugar de verdade; escolha em `location` (escritório, café, loft, estúdio) |

- `video`: `cartao` com título curto; `metade` quando há lista ou caixa em cima; `circulo` na órbita; `oculto` só
  por 1 a 2 s, para mostrar algo que precisa da tela toda.
- `focusY`: a altura do rosto em `cartao` e `circulo`; em `metade`, some 0,1 para a legenda não cair na boca.
- Comece 0,1 a 0,2 s antes do título, para o título bater com o fundo já aberto.
- Dois cenários seguidos: o fim de um igual ao começo do outro. O vídeo desliza de um encaixe ao outro.
- Não repita o mesmo cenário no vídeo, e não ponha lista e órbita com os mesmos nomes.

## Movimento

- **Chegar freia, sair acelera.** Entrada de 0,3 a 0,6 s; saída cerca de 25% mais curta. Nada em velocidade constante,
  exceto fundo que corre sem fim.
- **Uma coisa por vez.** Um elemento principal por trecho; o resto entra escalonado, com 2 a 4 quadros entre itens.
- **Uma direção por vídeo.** Escolha para onde as coisas correm e mantenha. Inverter só na virada.
- **Contraste de ritmo.** Rápido, parado, rápido. Tudo se mexendo o tempo todo cansa tanto quanto tudo parado.
- **Transforme em vez de trocar.** Um objeto que vira outro vale mais que um sumir e outro aparecer.
- **Corte no meio do movimento**, nunca depois que tudo parou. No máximo 3 tipos de transição por vídeo.
- **Desmontar a tela (grupo "Camadas e fios"):** `spaghetti` é a virada do vídeo, uma vez só; `explodeLayers` para "por dentro"
  ou capítulo novo (melhor com cenário e 2 a 4 elementos em `layer` diferentes); `spaceBlocks` para montar; `genieSuck` para
  guardar ou encerrar; `elasticStrands` e `pixelSmear` entre itens. Pedem 0,8 a 1,7 s: deixe a fala respirar nesse trecho e não
  ponha texto que precise ser lido em cima. No `spaghetti`, `x` e `y` ficam no que some (o rosto, o botão).
- **Explicar uma tela por partes:** `layersExplode`, 4 a 6 s, com o nome de cada camada seguindo a fala.
- **Rápidas (`fast*`):** mudam a tela inteira, com cenário e elementos. Guarde para a troca de assunto, nunca para um corte
  dentro da mesma frase. Corte na batida (`60 / bpm` segundos por batida) e o som com o pico no corte (`auto_sfx` já faz).
  Siga a direção do vídeo: `fastWhip` para a esquerda pede cubo e empilhado no mesmo sentido.
- **Vidro líquido (`liquid*`) e curva 3D (`bend*`):** a transição conta algo, então escolha pelo sentido da frase, não pela beleza. Tabela
  por intenção, dose e combinação com a música: `references/transicoes.md`.
- **Câmera:** `punchZoom` na palavra forte; `slowPush` em trecho sério. Não some zoom com cenário que está abrindo.

## Texto, fonte e cor

- Até 4 palavras por título. A tela resume, não repete a legenda.
- Dois papéis de fonte: uma de impacto (títulos) e uma de leitura (legenda). A serifada itálica é tempero: uma ou
  duas vezes no vídeo.
- Uma cor principal, uma de destaque e neutros. O destaque marca uma palavra por título.
- Texto sobre cenário precisa de área escura atrás: olhe o quadro reduzido a 35%. Se não ler ali, não lê no celular.
- Respeite a área segura: nada importante nos 8% de cima nem nos 15% de baixo, onde o Instagram põe os botões.
- Estilos prontos e como combinar: `references/estilos.md`.

## Som

- O som começa junto ou 2 a 3 quadros antes da imagem, nunca depois.
- **Coisa real pede som real:** `sfx/real-*` (porta, tesoura, teclado, moedas) e `sfx/ambiente-*`. O que escolher, onde encaixar e como
  gerar um que não existe: `references/sons.md`.
- **Troca de cena, animação e objeto se mexendo:** `sfx/transicao-*`, `sfx/anima-*` e `sfx/move-*`, no mesmo guia.
- **Música:** 12 estilos nossos, livres para uso comercial (`list_music`). Escolha pelo clima do vídeo e corte na batida.
- Um som por momento. Cenário usa `whoosh` baixo (0,4); a batida fica com o título.
- `auto_sfx` recalcula os sons automáticos: se o Fernando já moveu algum, acrescente só os novos à mão.
- Você não ouve. Diga isso e peça para ele conferir o volume.

## Conferência antes de avisar

Gere um quadro no meio de cada trecho e um em cada emenda. Descreva cada um em uma frase e responda:

- [ ] Nada cobre olhos ou boca, nem a legenda?
- [ ] Título e legenda legíveis com a imagem pequena?
- [ ] Há um só elemento principal no quadro?
- [ ] O fundo combina com o que é dito naquele segundo?
- [ ] Na emenda o vídeo desliza, sem salto nem tela vazia?
- [ ] Vidro líquido: há algo com contorno atrás dele, e o texto em cima continua legível?
- [ ] Transição de tela inteira: gerei quadros em 20%, 50% e 80% dela, e não só no corte?
- [ ] Sobrou algum texto de exemplo da biblioteca ("Chutes da IA", "Seu texto aqui")?
- [ ] O que o Fernando colocou continua igual?

Falhou um, corrija e gere de novo. Não declare que ficou bom: diga o que conferiu e o que não dá para conferir.

## Faltou um efeito?

Primeiro veja `get_library`. Se não existir, crie na nossa biblioteca (passos no `CLAUDE.md` do editor) em vez de
instalar pacote. O desenho tem que depender só do número do quadro: nada de `Math.random`, `Date` ou animação CSS.
Cenário novo: componente em `src/library/scenes/`, campos de `sceneFields` e registro em `scenes/index.ts`.

Vídeo sem rosto que conta uma história: planeje com `references/direcao.md`. Cena 3D: `references/blender.md`.

Fontes de estudo e licenças: `references/fontes.md`.
