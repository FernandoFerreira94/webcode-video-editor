# webcode-video-editor

Editor de vídeo com IA da WebCodeFF. Você grava falando para a câmera; a ferramenta corta as pausas,
transcreve, e o Claude monta toda a animação (legendas, títulos, gráficos, desenhos, transições,
câmera e sons) com a **nossa própria biblioteca de motion**.

## Status

- [x] **Fase 0 — motor:** corte de silêncio, transcrição local, biblioteca de motion, render.
- [x] **Fase 1 — editor visual:** preview, timeline com camadas, painel de propriedades, biblioteca, desfazer, salvamento automático.
- [ ] Fase 2 — notas em lote + servidor MCP para o Claude aplicar as correções.
- [ ] Fase 3 — troca de voz e tom, imagens por IA sob demanda, SFX automáticos.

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
npm run editor

# 4. Exporta o MP4
npm run render -- projects/meu-reel/project.json
```

Ver a biblioteca inteira: `npm run studio` → composição **Library**, ou `npm run render:library`.

## Editor visual

`npm run editor` e abra http://localhost:3333.

- **Esquerda:** biblioteca (motion, transições, câmera, sons). Clique para adicionar no cursor.
- **Centro:** preview em tempo real do vídeo final.
- **Direita:** propriedades do elemento selecionado (geradas do schema de cada componente) ou do projeto/legenda.
- **Embaixo:** timeline. Arraste blocos para mover, as bordas para mudar a duração, clique na régua para posicionar o cursor.
- Atalhos: Espaço toca/pausa · ← → um quadro (Shift = 1 s) · Delete apaga · Ctrl+Z / Ctrl+Shift+Z · Esc tira a seleção.
- Salva sozinho no `project.json`. Se o arquivo mudar por fora (ex.: o Claude editou), o editor recarrega; se você também tinha mudanças, pergunta qual versão manter.

## Biblioteca de motion

Veja [docs/LIBRARY.md](docs/LIBRARY.md).

## Licença do Remotion

Gratuito para pessoa física e empresas de até 3 pessoas. Se a ferramenta for vendida para
terceiros, revisar a licença da empresa no site do Remotion.
