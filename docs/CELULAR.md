# Abrir o editor no celular

O editor não tem login, por isso só aceita conexão deste PC. Para o celular, use o Tailscale: uma rede
privada só com os seus aparelhos, com HTTPS (exigido para instalar como app). O PC precisa estar ligado.

1. Instale o Tailscale no PC e no celular e entre com a mesma conta.
2. No PC, com o editor aberto: `tailscale serve --bg 3333`. Ele mostra um endereço `https://...ts.net`.
3. Abra esse endereço no celular e use **Adicionar à tela inicial** (no Android, **Instalar app**).

Não use `tailscale funnel`: ele abre o editor para a internet inteira.
