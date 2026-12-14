# Usar o editor por outro agente (MCP local)

O servidor roda neste PC, por stdio, sem internet e sem custo. Serve para qualquer cliente que aceite
MCP local. O vídeo nunca é enviado: só vão ao agente textos curtos e, quando ele pede, um quadro.

## Claude Code

Dentro da pasta do projeto já funciona (`.mcp.json`). Para usar de qualquer pasta:

```powershell
claude mcp add --scope user video-editor -- node C:/Users/ferna/Desktop/WebCode/webcode-video-editor/mcp/start.mjs
```

## Muse Code (terminal)

Em `~/.config/muse/settings.json` (some com o que já houver no arquivo):

```json
{
  "schema_version": 1,
  "mcp_servers": {
    "video-editor": {
      "transport": "stdio",
      "command": "node",
      "args": ["C:/Users/ferna/Desktop/WebCode/webcode-video-editor/mcp/start.mjs"],
      "enabled": true,
      "mode": "optional"
    }
  }
}
```

Depois, `/mcp` dentro do Muse lista as ferramentas. Se o Muse Code rodar no WSL, troque `"node"` por
`"/mnt/c/nvm4w/nodejs/node.exe"`: o servidor continua rodando no Windows, onde estão o ffmpeg e os vídeos.
Formato conforme https://dev.meta.ai/docs/muse-code/extending. Ainda não foi testado com o Muse.

O Muse do site, do celular e do WhatsApp roda na nuvem e **não enxerga** um servidor local.

## Fluxo

`prepare_video` (caminho do arquivo) → `job_status` → `get_transcript` → `get_library` → `edit_project` →
`auto_sfx` → `render_frame` → `export_video`. O editor aberto mostra cada mudança em cerca de 2 segundos.
