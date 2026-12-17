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
