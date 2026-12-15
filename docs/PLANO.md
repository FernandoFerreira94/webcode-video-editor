# Plano e estado do projeto (handoff para o PC)

Atualizado em 13/12/2026. Leia este arquivo e o `CLAUDE.md` antes de continuar.

## Origem

O Fernando mandou um anúncio do **Reel Pronto** (Instagram, eduardosantos.ia). Engenharia reversa: é uma
skill do Claude Code (`modo-editor.zip`) que instala ffmpeg (cortes e render), faster-whisper (legendas),
Remotion (motion), ~186 efeitos sonoros e gera um guia de estilo a partir de referências. Não tem editor
visual, notas por momento nem troca de voz. Proposta completa: Claude Doc "Ferramenta de edição de vídeo
com IA: engenharia reversa e proposta".

## Decisões do Fernando

- Caminho escolhido: **app web com Remotion + editor visual + servidor MCP** (das 3 opções propostas).
- **Biblioteca de motion, transições e efeitos 100% própria**, feita em código (sem pacotes de animação de terceiros).
- Fases aprovadas uma a uma: 0, 1, 2 e 3.
- Voz por IA: **ficar com a ElevenLabs** (clonagem local com Chatterbox foi descartada; a placa é AMD
  Radeon, e o PyTorch no Windows ainda não cobre bem as placas de notebook).
- Nada pago (imagem, vídeo, voz) é gerado sem pedido explícito.

## Entregue (PRs empilhados, mesclar na ordem)

| PR | Branch | Conteúdo |
|---|---|---|
| #1 | `feat/fase-0-motor` → `main` | Schema do projeto, biblioteca (9 elementos, 7 transições, 4 câmeras, legenda dinâmica), corte de silêncio, transcrição, render |
| #2 | `feat/fase-1-editor` → #1 | Editor Next.js: preview, timeline, propriedades, biblioteca, desfazer, salvamento, recarrega quando o arquivo muda por fora |
| #3 | `feat/fase-2-notas-mcp` → #2 | Notas por momento/elemento/ponto, envio em lote, servidor MCP, aplicar sozinho com `claude -p` (opcional) |
| #4 | `feat/fase-3-voz-sons` → #3 | Voz local (ffmpeg), troca de voz ElevenLabs, 12 SFX próprios, sons automáticos, mídia |

## Verificação no PC (13/12/2026, Windows 11)

Testado e funcionando: vitrine, editor no navegador, `render_frame`, `process_voice`, transcrição com
faster-whisper, `prepare-video`, `render` e o servidor MCP com o comando do `.mcp.json`.

Ainda NÃO verificado:
1. Gravação real (os testes usaram voz sintética do Windows e imagem de teste).
2. Chamada real à ElevenLabs (precisa de `ELEVENLABS_API_KEY`).
3. `replace_project` e `import_media` do MCP, e aplicar notas sozinho (`CLAUDE_AUTOAPPLY=1`).

Em aberto: 1 exportação em 8 falhou ao juntar o arquivo final (pasta temporária do Remotion sumiu) e não
se repetiu. O Remotion também avisa que espera zod 4.6.7 (o projeto usa 3.25).

## Próximos passos no PC

1. Clonar o repositório e fazer checkout de `feat/fase-3-voz-sons` (contém tudo).
2. Instalar: Node 20+, ffmpeg no PATH (`winget install Gyan.FFmpeg`), Python + `pip install faster-whisper`, `npm install`.
3. Testar na ordem da lista acima e corrigir o que quebrar (é aqui que bugs visuais vão aparecer).
4. Gravar um bruto real de 30–60 s e rodar o fluxo completo: `prepare-video` → Claude gera o motion via MCP → ajustes no editor → notas → render.
5. Ajustar a biblioteca ao gosto dele (ele ainda não viu as animações).
6. Mesclar os PRs na ordem 1 → 4 quando estiver tudo certo.

## Ideias depois

Guia de estilo gerado a partir de Reels de referência (como o Reel Pronto faz), mais componentes
(lower third, split screen, cronômetro, mockup de navegador), render em nuvem, clonagem de voz via API da ElevenLabs.

## Fase 4: texto, tipografia e legendas (branch `feat/fase-4-texto-efeitos`, 14/12/2026)

Pedido do Fernando: foco em efeitos, animações, transições, sons, câmera e legenda; texto como elemento
nativo; tipografia melhor. Outra thread cuida da UI geral, upload, exportar, PWA e MCP: não mexer nisso.
Regra dele: mostrar print/render de cada bloco e **não commitar sem avisar**.

Feito (sem commit até ele autorizar):
- `public/fonts`: 25 famílias locais (16 novas em 14/12); `src/library/type/fonts.ts` carrega tudo sem internet.
- `src/library/type/`: `styles.ts` (36 estilos), `animate.ts` (30 entradas, 15 saídas, 15 movimentos),
  `rich.ts` (*destaque* e quebra de linha), `StyledText.tsx` (desenho em duas camadas).
- Overlay `text` (`src/library/text/Text.tsx`), com som automático conforme a entrada.
- Legenda (`KineticCaption`) usa os mesmos estilos; `captions` ganhou `style`, `highlight`, `size`.
- Vitrines no studio: `Tipografia`, `Tipografia2` e `Animacoes` (stills), `TextoAnimado`, `Legendas`.
- Regra do Fernando (14/12): o objetivo é variedade na biblioteca; para mostrar, basta uma imagem por bloco
  (`remotion still` das pranchas em `out/biblioteca/`), sem render de vídeo.

Falta:
1. Campos novos de `captions` e o overlay `text` no Inspector do editor (UI é da outra thread: combinar).
2. Os elementos novos (ver abaixo) no Inspector e na aba Biblioteca do editor, se a UI listar tipos à mão.
3. Atualizar o `CLAUDE.md` (regra de quando usar `text` e as transições/câmeras novas).

Também feito: 6 transições (spin, blurDip, lightLeak, doors, blinds, zoomThrough), 4 câmeras (zoomOut,
drift, pulse, handheld) e 6 sons (whoosh-giro, shimmer, thud, heartbeat, shutter, riser-curto).

Segunda leva (14/12, pedido "muito mais variações de tudo"), também sem commit:
- Transições: 35 (22 novas em `transitions/extra.tsx`). Câmera: 24 (16 novas em `camera/extra.ts`).
- Sons: 67 (49 novos). O `whoosh-giro` da primeira leva estava quase mudo (filtro `bandpass` sem
  `width_type=h`); corrigido. Teste novo: `tests/library-sfx.test.ts`.
- Elementos: 27 (17 novos em `graphics/`). Os efeitos de imagem viraram o overlay `screenFx` (14 tipos),
  sem mexer no `Reel.tsx` nem no schema.
- Pranchas `Prancha-*` (stills) em `out/biblioteca/`: transicoes, camera, elementos, efeitos.
- Texto não foi ampliado nesta leva (já estava em 36 estilos e 30/15/15 animações).
