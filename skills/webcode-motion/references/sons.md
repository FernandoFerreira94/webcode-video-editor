# Sons: quando usar e qual escolher

Três famílias na aba Sons. Todas são nossas e podem ir em vídeo comercial.

| Família | Arquivos | Para quê |
|---|---|---|
| Sons reais | `sfx/real-*.wav` | a imagem mostra uma coisa de verdade: porta, tesoura, teclado, moedas |
| Ambiente | `sfx/ambiente-*.mp3` | dar lugar à cena: café, rua, chuva, mar. Perto de 19 s, já vem baixo |
| Efeitos | `sfx/*.wav` | gráfico, tecnologia, humor e transição do editor |

## Primeiro decida se precisa de som

- **A música conduz.** Em vídeo com trilha, escolha de 2 a 5 momentos (a revelação, o clique que importa, a marca). O resto fica com a batida.
- **Cena com objeto real pede o som daquele objeto**, com o material certo. Sem o som certo, deixe em silêncio: som parecido denuncia.
- **Vídeo do Fernando falando:** a voz ganha sempre. Nada em cima de palavra importante.
- Carrilhão, sininho e nota de piano deixam cara de modelo pronto. Só quando o assunto for música, jogo ou o próprio aviso do celular.

## O que pedir em cada momento

| Momento | Som |
|---|---|
| Algo surge, cartão vira | `real-surge` |
| Clique, palavra marcada | `real-tecla`, `real-mouse` |
| Troca de título | `real-titulo` |
| Marca no fim | `real-logo` |
| Volta depois da pausa | `real-queda-seca` |
| Passa rápido / passa macio | `real-passa-rapido` / `real-passa-suave` |
| Cartão ou folha entra | `real-cartao-desliza`, `real-pagina` |
| Prepara a revelação | `real-subida-ar` (o pico fica no fim: termine no corte) |
| Aviso, cliente chamando | `real-celular-vibra`, `real-celular-toca`, `real-campainha` |
| Venda, pagamento | `real-caixa-registradora`, `real-moedas` |
| Salão | `real-tesoura`, `real-spray`, `real-agua-torneira`, `real-pano` |

## Encaixe

- **A pausa vale mais que o impacto.** Corte a música de 0,15 a 0,5 s antes da virada e volte com uma batida.
- O pico do som, não o começo do arquivo, cai na ação. `npm run make-foley -- NOME` mostra o pico (`peak at`) de cada um.
- **Camadas:** ambiente no fundo, som da ação no meio, voz ou música na frente.
- **Som que atravessa o corte:** o ambiente da próxima cena entra um pouco antes da imagem, ou o da anterior sobra um pouco depois.
- Coisa que se repete (passos, teclas) não pode soar igual toda vez: gere outra versão com `--pedido`.

## Som que não temos

```
npm run make-foley -- --pedido "an office stapler pressed" grampeador
```

O pedido é em inglês e o arquivo sai em `public/media/grampeador.wav`. Leia a resposta:

- `clean`: arquivo sem defeito. Não quer dizer que combina com a cena.
- `earshot makes no X`: o catálogo não tem, e o arquivo é só o mais próximo. Não use como se fosse o certo.
- `not understood` ou `not in this sound`: parte do pedido ficou de fora. Escreva de outro jeito.

Para entrar na biblioteca, some a linha em `scripts/make-foley.mjs`, rode com o nome e atualize `docs/LIBRARY.md`.

**Você não ouve.** Informe o que mediu e peça ao Fernando para conferir.

## Instalação (uma vez por computador)

```
uv tool install --python 3.12 "earshot @ git+https://github.com/Leonxlnx/earshot@613c86743cc912c1dbbbf7a8c54ac472184b5b05"
```

A versão é fixa de propósito: outra pode mudar os sons. Gerar não usa internet, crédito nem IA paga.
