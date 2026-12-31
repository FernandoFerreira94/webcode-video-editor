# webcode-video-editor

Editor de vídeo com IA da WebCodeFF. O Fernando grava falando de frente para a câmera; o Claude gera
toda a camada de motion (legendas, títulos, gráficos, desenhos, imagens, transições, câmera, sons)
editando um único arquivo de projeto. Stack: Remotion 4 + React 19 + TypeScript + zod.

## Regra de ouro

**O projeto (`projects/<nome>/project.json`) é a única fonte da verdade.** Editor visual (fase 1) e
Claude (fase 2, via MCP) editam o mesmo JSON. Nunca gere vídeo "por fora" do projeto.
Schema em `src/project/schema.ts` — respeite-o à risca.

Tempos:
- `cuts[]` e `words[]` → segundos do **bruto**.
- `overlays`, `transitions`, `camera`, `sfx`, `notes` → segundos do **vídeo final** (já cortado).
- Para achar quando uma palavra aparece no final, use a lógica de `src/project/time.ts` (`outputWords`).

## Como gerar o motion de um vídeo

Antes de animar, use a skill `webcode-motion` (`skills/webcode-motion/`): direção, estilos e conferência.

1. Rode `npm run prepare-video -- bruto.mp4 --name <nome>` (corta silêncio + transcreve).
2. Leia `words` e converta para o tempo final (somando os trechos de `cuts`).
3. Divida a fala em **beats** (uma ideia por frase, ~2–4 s cada).
4. Para cada beat escolha **no máximo um** elemento principal em `src/library/registry.ts`,
   guiado pelo campo `description` de cada item. Regras:
   - Número, preço, % falado → `counter`.
   - Comparação / antes e depois → `barChart`.
   - Enumeração de passos, erros, benefícios → `listReveal`.
   - Pedido, busca, comando, "eu perguntei pra IA" → `typeOn`.
   - Virada, resultado, palavra forte → `punchTitle`.
   - Ideia central do trecho → `serifAccent`.
   - Apontar algo / reforço visual → `drawShape` ou `iconPop`.
   - Mostrar produto, print, tela → `imageCard`.
   - Fundo animado atrás do rosto → um `scene*` (cenário); ele soma com o elemento principal.
   - Dado que prova a fala sem esconder o rosto → `glassCard`. Várias telas numa tomada só → `cameraPath`. Acabamento: papel, neon, cartaz, argila, vidro ou vidro líquido (`theme`). "É só clicar" → `tapCursor`.
   - Detalhe de uma tela → `liquidLens`. Um sistema que faz várias coisas → `liquidSplit`. Aviso com resultado → `liquidIsland`. Uma palavra leve e enorme → `liquidText`.
   - Apresentar alguém → `lowerThird`. Depoimento → `quote`. Fala do cliente → `speechBubble` ou `chatBubbles`.
   - Oferta, desconto → `priceDrop` ou `sticker`. Nota, prova social → `rating`. Fatia ("7 em 10") → `ring`.
   - Processo em ordem → `steps`. Duas opções frente a frente → `versus`. Meta, andamento → `progressBar`.
   - Expectativa → `countdown`. Conquista → `confetti` ou `emojiRain`. Venda, alerta → `notification`.
   - Clima de um trecho inteiro (cinema, nostalgia, chuva) → `screenFx`. Apontar um detalhe → `spotlight`.
5. Respiro: deixe ~30–40% do vídeo só com rosto + legenda. Motion em todo segundo cansa.
6. Câmera: `punchZoom` nas frases de ênfase (1 a cada ~6–10 s); `slowPush` em trechos sérios.
7. Transições: só nos cortes que mudam de assunto (`at` = início do trecho em `cuts`, no tempo final).
   `flash`/`whipPan` = energia; `zoomBlur` = virada; `colorWipe` = novo bloco; `glitch` = humor/erro.
   Vídeo da Bubbly ou da WebCode: prefira os itens `bubbly*`/`webcode*`, os cenários `sceneBubbly`/`sceneWebcode` e o
   `style.preset` `bubbly` ou `webcodeNeon`. Não misture as duas marcas no mesmo trecho.
   São 67 transições e 24 câmeras: varie, e escolha pela `description` de cada uma (`get_library`).
   Rápidas (`fast*`) trocam a **tela inteira**, com cenário e elementos juntos: use quando o assunto muda de verdade,
   de preferência entre duas telas diferentes, com o `at` na batida da música. `fastPhone` = "agora no celular", produto, app;
   `fastDive` = entrar no detalhe; `fastCube`/`fastFlip` = outro lado do assunto; `fastWhip`/`fastStack` = lista andando.
   Uma marcante (`fastPhone`, `fastSwirl`, `fastDoor`) por vídeo; as outras até três vezes. Não some movimento de câmera
   no mesmo instante e use a duração que o painel sugere (0,45 a 0,8 s): esticar tira a força.
   Vidro líquido (`liquid*`) e curva 3D (`bend*`) também trocam a tela inteira e pedem 0,9 a 1,3 s: guia em
   `skills/webcode-motion/references/transicoes.md`.
   Não repita a mesma transição duas vezes seguidas.
8. Quando um overlay ocupa o centro da tela, mude `captions.position` só se necessário — preferir
   posicionar o overlay em `top` e manter a legenda embaixo.
9. Use ids estáveis e legíveis (`o-counter-1`, `t-flash-2`). Ids são referência das notas.
10. Renderize com `npm run render -- projects/<nome>/project.json`.

## Servidor MCP `video-editor` (fase 2)

Prefira as ferramentas do MCP a editar o JSON à mão: elas validam tudo e gravam de forma atômica.
- Gerar motion do zero: `get_transcript` → `get_library` → `replace_project` (ou `edit_project` com vários `add`).
- Corrigir: `list_notes` → `get_project` → `edit_project` → `render_frame` nos momentos alterados → `resolve_notes`.
- Sempre confira pelo menos um quadro com `render_frame` depois de mudar algo visual.
- Depois de gerar ou mudar o motion, rode `auto_sfx` (mantém sons colocados à mão).
- Voz: `process_voice` (grátis). Troca de voz por IA e geração de imagem gastam créditos: só quando o
  Fernando pedir. Imagem gerada em outro conector entra no projeto com `import_media`.

- Lugar e tamanho de um overlay: campo `place` `{x, y, scale}` (o Fernando muda arrastando no vídeo). Ao editar
  outra coisa, não apague nem altere o `place` que já existe. Nos presets de posição, prefira as props.
- Vídeo novo: `prepare_video`; MP4 final: `export_video`; os dois são acompanhados com `job_status`.

## Notas de correção (fluxo em lote)

`notes[]` guarda pedidos de mudança do Fernando, presos a um momento (`start`/`end`), a um
elemento (`elementId`) e/ou a um ponto da tela (`point`, 0–1).

- Só aplique notas com `status: "sent"`. Ignore `draft` (ainda está escrevendo).
- Aplique **todas** as notas enviadas de uma vez, depois:
  - `status: "applied"` + `resolution` com uma frase do que mudou; ou
  - `status: "rejected"` + `resolution` explicando por quê (ex.: pedido ambíguo).
- `approved` e `review` são do Fernando: ele aprova no editor. Nunca escreva nesses campos. `review_status` diz se a versão atual
  está aprovada; qualquer mudança no vídeo depois disso pede nova aprovação.
- Não mexa no que nenhuma nota pediu.

## Biblioteca própria (`src/library/`)

Tudo é nosso: sem pacotes de animação de terceiros. Única exceção (31/12/2026): `three`, `@react-three/fiber` e `@remotion/three` para cena 3D de mundo (cidade, voo, chuva), sempre animada por `useCurrentFrame()`, nunca `useFrame()`. Para adicionar um item:
1. Crie o componente em `text/`, `graphics/` (overlays), ou registre em `transitions/` ou `camera/`.
2. Exporte um `schema` zod com `.describe()` nos campos que não são óbvios.
3. Leia cores e fontes só de `useTokens()` (nada de cor fixa, exceto semânticas como erro/sucesso e as das marcas, em `brand/colors.ts`).
4. Use as molas de `core/motion.ts` (`snappy`, `bouncy`, `smooth`) para manter o mesmo "peso".
5. Registre em `registry.ts` com `description` (quando usar) e `example` (é a prévia animada do card no editor).
   Ação no meio do elemento (clique, viagem) ganha som pelo campo `cues`.
6. Dê nome em português aos campos e opções novos em `components/editor/labels.ts` (o teste cobra)
   e ponha o item em um grupo do painel em `components/editor/groups.ts` (o teste também cobra).
7. Confira na vitrine: `npm run studio` → composição **Library**.

## Editor visual (fase 1)

"Cortar aqui", "Retirar trecho" e "Apagar trecho" usam `src/project/cuts.ts`: apagar um trecho já desloca overlays, câmera,
transições, sons e notas. Não mude `cuts` à mão sem fazer o mesmo.

Next.js 16 na raiz (`app/`, `components/editor/`, `lib/server/`). Ele lê e grava `projects/<nome>/project.json`
pela API `app/api/projects/[name]` (gravação atômica + validação zod + checagem de conflito por mtime) e
recarrega sozinho quando o arquivo muda por fora. Ou seja: **quando você (Claude) edita o project.json, o
Fernando vê a mudança no editor em ~2 s.** Grave sempre JSON válido pelo schema.

## Comandos

- `npm run app` — abre o editor (versão de uso) em http://localhost:3333; `-- --reiniciar` aplica código novo
- `npm run editor` — editor em modo de desenvolvimento, na mesma porta

- `npm run studio` — preview (composições Reel e Library)
- `npm run prepare-video -- bruto.mp4 --name x` — corte + transcrição
- `npm run render -- projects/x/project.json` — exporta MP4
- `npm run render:library` — exporta a vitrine da biblioteca
- `npm run typecheck`

## Custos

Tudo roda local e de graça. Imagem, voz ou SFX gerados por IA (Kairogen/ElevenLabs) só quando o
Fernando pedir explicitamente.
