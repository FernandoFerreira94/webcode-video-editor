# webcode-video-editor

Editor de vídeo com IA da WebCodeFF. Você grava falando para a câmera; a ferramenta corta as pausas,
transcreve, e o Claude monta toda a animação (legendas, títulos, gráficos, desenhos, transições,
câmera e sons) com a **nossa própria biblioteca de motion**.

## Status

- [x] **Fase 0 — motor:** corte de silêncio, transcrição local, biblioteca de motion, render.
- [x] **Fase 1 — editor visual:** preview, timeline com camadas, painel de propriedades, biblioteca, desfazer, salvamento automático.
- [x] **Fase 2 — notas + MCP:** notas presas ao momento e a um ponto da tela, envio em lote e servidor MCP para o Claude aplicar.
- [x] **Fase 3 — voz, mídia e sons:** efeito e tom de voz grátis, troca de voz por IA (ElevenLabs), mídia do projeto e biblioteca de sons própria com sons automáticos.

## Instalação (Windows)

1. Node 20+ e ffmpeg no PATH (`winget install Gyan.FFmpeg`).
2. Python 3.10+ e o transcritor: `pip install faster-whisper`
   (usa a GPU NVIDIA se houver; senão a CPU — o modelo `small` é um bom equilíbrio).
3. `npm install`

## Uso

```bash
# 1. Corta pausas e transcreve o bruto
npm run prepare-video -- C:\videos\bruto.mp4 --name meu-reel

# 2. Peça ao Claude Code: "gera o motion do projects/meu-reel/project.json"
#    (as regras estão no CLAUDE.md)

# 3. Edite no editor visual (http://localhost:3333)
npm run app

# 4. Exporta o MP4
npm run render -- projects/meu-reel/project.json
```

Ver a biblioteca inteira: `npm run studio` → composição **Library**, ou `npm run render:library`.

## Editor visual

`npm run atalho` cria o atalho **WebCode Video** na área de trabalho: ele liga o editor e abre numa janela
própria, sem terminal. Depois de mudar o código, `npm run app -- --reiniciar`. Para desenvolver, `npm run editor`.

- **Enviar vídeo:** na tela inicial, escolha ou arraste a gravação. Ela é convertida (se preciso), cortada e transcrita no PC.
- **Arrastar no vídeo:** clique numa animação para selecionar, arraste para mover, puxe um canto para mudar o tamanho.
  Gruda no meio da tela; segure Alt para soltar livre.
- **Pedir ao Claude:** escreva o pedido, ou use **Montar o vídeo inteiro**. Roda o Claude Code deste PC só com as ferramentas do editor.
- **Exportar vídeo:** gera o MP4 em `out/<nome>.mp4` e mostra **Baixar MP4**.
- Outros agentes (Muse, Cursor): [docs/MCP.md](docs/MCP.md). Celular: [docs/CELULAR.md](docs/CELULAR.md).

- **Esquerda:** biblioteca (motion, transições, câmera, sons). Clique para adicionar no cursor.
- **Centro:** preview em tempo real do vídeo final.
- **Direita:** propriedades do elemento selecionado (geradas do schema de cada componente) ou do projeto/legenda.
- **Embaixo:** timeline. Arraste blocos para mover, as bordas para mudar a duração, clique na régua para posicionar o cursor.
- Atalhos: Espaço toca/pausa · ← → um quadro (Shift = 1 s) · C corta no cursor · R retira um trecho (marca o início, ande até o fim e aperte de novo) · Delete apaga · Ctrl+Z desfaz · Ctrl+Y, Ctrl+X ou Ctrl+Shift+Z refaz · Esc tira a seleção.
- Salva sozinho no `project.json`. Se o arquivo mudar por fora (ex.: o Claude editou), o editor recarrega; se você também tinha mudanças, pergunta qual versão manter.

## Notas de correção e conexão com o Claude

1. No editor, aba **Notas**: pause onde quer mudar e clique em **+ Nota** (atalho `N`). Ela fica presa
   àquele segundo e, se houver, ao elemento selecionado. **+ Nota com ponto** marca o lugar da tela.
2. Junte quantas quiser (ficam como rascunho) e clique em **Enviar notas para o Claude**.
3. O Claude aplica pelo servidor MCP e marca cada nota como aplicada ou recusada, com uma frase do que fez.
   O editor recarrega sozinho e mostra as respostas.

**Conectar o Claude Code:** o `.mcp.json` na raiz já registra o servidor `video-editor`. Abra o Claude Code
na pasta do projeto, aprove o servidor e peça, por exemplo: *"aplica as notas enviadas do projeto meu-reel"*
ou *"gera o motion do projeto meu-reel"*.

**Aplicar sozinho ao enviar (opcional):** crie `.env.local` com `CLAUDE_AUTOAPPLY=1`. Ao enviar as notas, o
editor roda `claude -p` em segundo plano, liberando só as ferramentas do MCP do editor. Log em
`projects/<nome>/.claude-apply.log`.

Ferramentas do MCP: `list_projects`, `get_project`, `get_transcript`, `get_library`, `list_notes`,
`prepare_video`, `export_video`, `job_status`, `edit_project`, `replace_project`, `resolve_notes`, `auto_sfx`, `process_voice`, `list_media`, `import_media` e `render_frame` (devolve a imagem de um quadro para o
Claude conferir o resultado).

## Voz, mídia e sons (fase 3)

- **Efeito e tom de voz (grátis):** no painel Projeto → Voz, escolha um efeito (grave, agudo, rádio, locutor,
  robô, eco), ajuste o tom em semitons e clique em aplicar. Roda com ffmpeg no seu PC.
- **Troca de voz por IA (gasta créditos):** coloque `ELEVENLABS_API_KEY` no `.env.local`, reinicie o editor,
  escolha a voz e clique em trocar. Mantém seu ritmo e entonação e troca o timbre. Só roda quando você clica.
- **Mídia:** aba Mídia da biblioteca: envie imagens, vídeos ou sons; clique numa imagem para pôr no vídeo.
  No Claude Code, o Claude pode gerar uma imagem com seus conectores e trazer com `import_media`.
- **Sons:** biblioteca própria em `public/sfx` (70 efeitos de `npm run make-sfx` e 45 sons reais de
  `npm run make-foley`, sem direitos de terceiros). Aba Sons → **Sons automáticos** coloca o som certo em cada animação e transição.

## Biblioteca de motion

Veja [docs/LIBRARY.md](docs/LIBRARY.md).

## Licença do Remotion

Gratuito para pessoa física e empresas de até 3 pessoas. Se a ferramenta for vendida para
terceiros, revisar a licença da empresa no site do Remotion.
