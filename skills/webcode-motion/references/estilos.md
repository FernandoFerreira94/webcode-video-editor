# Estilos de vídeo

Escolha **um** por vídeo e diga qual escolheu. Misturar dois é o jeito mais rápido de parecer amador.
Cores entram por `style.preset` e `style.overrides`; os nomes abaixo são os `type` da biblioteca.

| Estilo | Para quê | Fundo | Texto | Ritmo e transição |
|---|---|---|---|---|
| **WebCode** (padrão) | bastidor, ferramenta, dica | `sceneRays`, `sceneCode`, `sceneEditTrack` | `punchTitle` + `serifAccent` | rápido; `flash`, `zoomBlur` |
| **Produto** | mostrar sistema ou tela | `sceneBlocks`, `sceneTunnel` | `serifAccent`, `typeOn` | médio; o produto se transforma na tela; `slideUp` |
| **Explicação** | como funciona, passo a passo | `sceneAurora`, `sceneOrbit` | `listReveal`, `counter`, `barChart` | médio; um passo por vez; `whipPan` |
| **Manifesto** | opinião, virada, "chega de" | `sceneMarquee`, `sceneRays` | quase nada além do letreiro | muito rápido, com uma parada total antes da frase final; `glitch` uma vez |
| **História** | caso real, trecho emocional | `sceneAurora` com `speed: 0.6`, rosto em tela cheia | `serifAccent` | lento; `slowPush`; corte seco ou `iris` no fim |
| **Showreel** (Bubbly, sem rosto) | divulgar o app só com música | o próprio item, em tela cheia | `bubblyShowWords` | corte seco na batida de 128 BPM; sem transição, câmera ou legenda |
| **Cinético** (Bubbly, Reel em pé, sem rosto) | contar uma história curta com tipografia cinética, mini-mundos ilustrados e a Bolha | o próprio item, em tela cheia | `bubblyKinWords` | uma palavra gigante por tela, cor chapada trocando seco a cada frase, entrada com desfoque; ~3 batidas (1,4 s) por tela |
| **Ritmo** (Bubbly, Reel em pé, sem rosto; aprovado no "Bora" e no "Meia-noite") | divulgar o app no compasso de uma música | palavras: o próprio item; aparelho 3D: `bubblyKinWords` vazio atrás | `bubblyKinWords` | tudo na grade da batida; `fast*` só na troca de assunto; a virada é o aparelho 3D que se transforma |
| **Suspense** (Bubbly, Reel em pé, sem rosto; em avaliação) | vídeo escuro, com música lenta | o próprio item, preto; ponha `style.overrides.bg` em `#07080C`, senão o `morph3d` clareia a tela ao entrar e sair | `bubblyNoir` (`lines`) | uma luz por vez: vermelho, ciano e lavanda só na revelação; corte seco na batida, sem `fast*`. Modelo: `projects/bubbly-suspense` |

No Showreel, parta de `projects/modelo-showreel-bubbly`: troque os textos e mantenha os tempos, que seguem a trilha. Cada
`bubblyShow*` ocupa a tela toda, um por vez. Não use `auto_sfx`: a trilha já traz os efeitos. Avise que os flashes rápidos podem
incomodar quem tem sensibilidade à luz (`flashes: "suaves"` reduz).

## Paletas que funcionam com o rosto

Pele e luz quente puxam para laranja: fundo escuro ou frio separa o rosto do cenário.

| Nome | bg | primary | accent |
|---|---|---|---|
| WebCode | `#0B0B0F` | `#FF5A1F` | `#FFD23F` |
| Noite | `#0A0A14` | `#7C3AED` | `#22D3EE` |
| Papel (preset `clean`) | `#F4F1EA` | `#111111` | `#FF5A1F` |

Na paleta Papel, o topo dos cenários ainda escurece para o título: confira a leitura antes de usar.

## Legenda

- Até 3 palavras por vez; a palavra falada ganha a cor de destaque.
- Fica embaixo. Só sobe se algo importante ocupar a base.
- Corrija nomes próprios e pontuação antes de animar: erro de legenda aparece mais que erro de animação.

No Cinético, parta de `projects/vida-de-quem-atende` (gancho, caos de mensagens, problema, "CALMA!", 4 mini-mundos, pergunta e Bolha no fio).
A origem é o Reel "Teia de aranha" (catálogo de efeitos E1–E25 em `Projetos/bubbly/referencia-insta/engenharia-reversa.md`).
Regras: troque a cor do fundo a cada item e não repita a anterior; uma virada metalinguística ou "CALMA!" no meio; a Bolha abre ou fecha.
Sem voz o texto conta a história sozinho; voz gerada (Marianne) só com o OK do Fernando, porque gasta crédito.

## Ritmo: como montar

Parta de `projects/modelo-ritmo-bubbly` (32 s, compasso de 2 s). O "Bora" (`bubbly-bora`) é a versão com mais cenas; o "Meia-noite"
(`bubbly-meia-noite`) é a versão lenta, numa tela só (`bubblyKinMidnight`), que amanhece e entrega o celular ao objeto 3D.

1. **Meça a música antes de escrever.** Ache o segundo do primeiro tempo forte e o tamanho do compasso, na gravação que o Fernando mandar.
   Toda troca cai em `início + n × compasso`. No modelo, `início = 0` e `compasso = 2`: recalcule os tempos das cenas, das transições e dos sons.
2. **Roteiro em blocos de compasso:** gancho (1), lista de palavras (2, uma a cada meio compasso), celular em uso (2), aviso (1),
   três aparelhos (4), por dentro da tela (2), refrão (2), Bolha com a chamada (2). Música lenta pede menos cenas, não cenas esticadas.
3. **Três aparelhos:** `morph3d` com `fromDevice: celular`, `viaDevice: tablet`, `toDevice: notebook`. `morphAt` e `nextAt` são contados
   da entrada do elemento: ponha 0,1 s antes da batida, para o corpo já estar no trecho rápido quando ela bate. Deixe pelo menos 1 s de
   descanso entre o fim de uma troca e o começo da outra, senão não dá tempo de ler a tela.
4. **Telas de verdade:** `public/telas/bubbly/{celular,tablet,computador}.jpg` (salão fictício). Imagem de celular precisa trazer uma faixa
   de status em cima, porque a câmera do aparelho cobre esse pedaço. Nunca use tela com dado de cliente real.
5. **Sons:** `whoosh-longo` 0,05 s antes da transformação, `pop-grave` quando o tablet firma, `thud` quando o notebook pousa. Não use `auto_sfx`.
6. **Música:** o MP4 de postar sai sem ela; a faixa entra pelo Instagram, no segundo combinado.
