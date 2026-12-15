# Pendências do Fernando — módulo Clone (15/12)

## 1. Criar a chave da ElevenLabs (voz)
1. Entre em https://elevenlabs.io e faça login.
2. Menu da conta > **API Keys** > **Create API Key**.
3. Copie a chave (aparece uma vez só).
4. Cole no chat para mim, ou abra `Desktop\WebCode\webcode-video-editor\.env.local` e adicione a linha:
   `ELEVENLABS_API_KEY=sua_chave`

## 2. Criar a chave da HeyGen (rosto)
1. Entre em https://app.heygen.com e faça login.
2. **Settings > API** (ou Subscriptions & API) > gere a chave.
3. Cole no chat, ou adicione no `.env.local`:
   `HEYGEN_API_KEY=sua_chave`
4. Atenção: a API da HeyGen cobra à parte da assinatura do app. Confira o saldo antes.

## 3. Aprovar o visual do anúncio
Olhe as 3 imagens enviadas e diga qual segue (ou o que ajustar).

## 4. Apagar os arquivos de teste (autorizado por você)
O bloqueio do PC impede que eu rode `rm -rf`. Rode você no PowerShell:

```powershell
cd C:\Users\ferna\Desktop\WebCode\webcode-video-editor
Remove-Item -Recurse -Force clones\Clone-de-teste, projects\Teste-do-clone, projects\Teste-do-clone-2, out\Teste-do-clone.mp4, out\covers\Teste-do-clone-1797327209106.jpg, public\media\clone-Clone-de-teste.svg
```

## 5. Decidir o commit do módulo Clone
O Clone está sem commit e tem 6 arquivos em conflito com a outra sessão. Diga se eu junto e commito (só os arquivos da tarefa).
