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
| **Apple** (sem rosto) | apresentar produto com calma e acabamento | `cameraPath` claro, preset `vidroClaro` | `text` estilo `puro`, entrada `desfoque` | uma tomada só: a câmera viaja entre as telas; `blurDip` só na abertura e no fim |
| **Talking Head** (com rosto) | opinião ou explicação com dado que prova | rosto; nos dados, `sceneAurora` com `video: oculto` | legenda `foco` + `glassCard` | corte a cada 2 a 4 s entre rosto e dado; `fastWhip`, `flash`, `fastDive` |
| **Vidro líquido** (sem rosto) | app, tecnologia leve, "tudo flui", "num lugar só" | acabamento `liquido` | `liquidText` na abertura, `text` estilo `puro` no resto | calmo e contínuo; `liquidDrop`, `liquidWave`, `liquidMerge`, uma de cada |
| **Motion Design** (sem rosto) | promo curta de sistema | `cameraPath` com `route: mergulho`, preset `vidroEscuro` | `text` estilo `puro` | uma cor só (`primary` e `accent` iguais); termina num clique de verdade |
| **Editorial** (sem rosto) | história ou dado com cara de revista | acabamento `papel` | título com `font: dmserif` | calmo, 2,4 s por parada; `slideUp` na abertura e no fim |
| **Cartaz** (sem rosto) | opinião forte, "chega de" | acabamento `cartaz` | título com `font: anton`, em maiúsculas | rápido; `route: diagonal`; `fastStack`, `fastWhip` |
| **Neon** (sem rosto) | IA, automação, passo a passo técnico | acabamento `neon` | título com `font: mono` | médio; `route: mergulho`; `glitch` uma vez |
| **Argila** (sem rosto) | app do dia a dia, tom leve (combina com a Bubbly) | acabamento `argila` | título com `font: fredoka` | calmo; `route: descer`; `bubble` |
| **Objeto contínuo** (Bubbly, Reel em pé, sem rosto; aprovado) | apresentar o app inteiro num plano só, em 3D | o próprio item, em tela cheia | já vem no item, um título curto por cena | 120 batidas por minuto, compasso de 2 s; nada entra por corte: cada objeto vira o próximo (`bubblyObjeto3d`) |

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

## Cartões e câmera: Apple, Talking Head, Motion Design, Editorial, Cartaz, Neon, Argila e Vidro líquido

Parta de um modelo, sempre por cópia:

| Pedido | Modelo |
|---|---|
| produto com calma | `modelo-apple` (claro), `modelo-apple-noite` (escuro, telas em roda) |
| oferta com preço | `modelo-apple-oferta`, `modelo-motion-oferta` |
| história ou dado | `modelo-editorial`, `modelo-antes-depois` |
| provocação | `modelo-cartaz` |
| IA e automação | `modelo-neon`, `modelo-motion-design` |
| tom leve | `modelo-argila` |
| app fluido, tudo num lugar | `modelo-vidro-liquido` |
| Fernando falando | `modelo-talking-head`, `modelo-talking-revista`, `modelo-talking-cartaz` |

Nomes, preços e números deles são inventados: troque todos, e nunca apresente número que o Fernando não confirmou. Depoimento só com frase
e nome reais, autorizados pelo cliente.

1. **Um cartão por vez**, com um dado só. Se a frase não tem dado, não ponha cartão.
2. **Câmera contínua:** de 2 a 6 paradas, no mínimo 1,8 s cada. Com voz, ponha `at` de cada parada na palavra que a apresenta. O `cameraPath`
   ocupa a tela toda e não aceita cenário atrás.
3. **Talking Head:** aplique num projeto com vídeo gravado e tire os `scenePlace` do modelo, que só guardam o lugar do rosto. Aviso e chave cabem
   embaixo da legenda (`y: 0.84`); número, barras e anel pedem a tela sem rosto. Se o cartão cobrir a mão ou a boca, mude o `y`.
4. **Clique:** o `at` do `tapCursor` cai no mesmo instante do `tapAt` do cartão (some o `start` de cada um). O som é automático.
5. **Um acabamento por vídeo:** o mesmo `theme` nos cartões, na câmera e no `sceneMaterial`. A exceção é o antes e depois.
6. **Vidro precisa de fundo:** sobre preto liso ele some. Use vídeo, `sceneAurora` ou as luzes do próprio `cameraPath`. O líquido precisa de
   contorno para entortar (print, foto, `sceneMaterial` com `theme: liquido`): sobre degradê liso ele parece vidro comum.
7. **Sons:** aqui o `auto_sfx` serve; ele põe um som na viagem da câmera e em cada clique.

## Objeto contínuo: como montar

Parta de `projects/modelo-objeto-3d-bubbly` (40 s, trilha `music/objeto-bubbly.mp3`). Roteiro: gota, nome, celular, calendário, esteira
de recados, agenda do dia (a Bolha salta de horário em horário), caixa com a moeda, mosaico de telas e nome de novo.

1. **Trocar só o texto ou as telas:** campos do `bubblyObjeto3d`. As nove telas ficam em `screensFolder` (`.jpg`, salão fictício).
   Mantenha os tempos: imagem, trilha e sons seguem a mesma batida.
2. **Regra do estilo:** nenhum objeto some para outro aparecer. O que sai derrete, estica, abre ou se parte no que entra, e as pontas das
   duas cenas têm a mesma câmera, luz e posição. Onde não há forma em comum, use a chicotada de câmera (no máximo duas por vídeo).
3. **Ritmo:** o movimento cai na batida (0,5 s) e a troca de cena no compasso (2 s). Depois de cada troca, pelo menos 1 s para ler.
4. **Cena nova:** o desenho fica em `src/library/objeto3d/shaders.ts` e o movimento em `timeline.ts` (funções puras do tempo).
   Para virar um objeto fino, passe antes por uma gota: das letras direto para o celular, a forma vira caco.
5. **Conferir as emendas:** gere quadros a cada 0,1 s em volta de 4, 14, 20, 26, 32 e 36 s. Procure tela vazia, salto de tamanho e textura
   da cena anterior reaparecendo.
6. **Mascote:** a Bolha 3D (`cloud` e `cloudMat`) segue as medidas de `brand/Bolha.tsx`. Mudou lá, mude aqui e compare lado a lado.
   Ela só aparece onde faz sentido para o app: nada de cenário genérico, como rua ou cidade.
7. **Sons:** já estão no modelo, um por gesto. Não use `auto_sfx`.
8. **Natal** (em avaliação): `bubblyNatal3d` segue o mesmo princípio, de noite e com neve (30 s, 96 batidas por minuto). Parta de
   `projects/bubbly-natal-luz`; cenas em `src/library/natal3d/`, trilha em `scripts/make-natal-music.py`.
9. **Natal rápido, com a turma** (em avaliação): `bubblyAgendaNatal` (30 s, 121 bpm, uma troca por compasso) parte de `projects/bubbly-agenda-natal`.
   A grade está em `natal3d/agenda.ts`: `at(compasso, batida)`; nada tem tempo escrito à mão. A Bolha pula na última batida e a queda dela
   muda o objeto. Os cinco integrantes em 3D (`INTEGRANTES`, em `shaders.ts`) abrem a boca pelo volume da fala (`vozes.ts`, gerado por
   `scripts/make-natal-agenda.py`). Para casar com uma música do Instagram, meça a batida e onde cai o primeiro tempo forte do trecho.
10. **Cena pesada demora para abrir:** o tempo de compilar vem de quantas vezes `map()` aparece no texto do shader, não do desenho em si.
   Mantenha uma chamada só, dentro do laço, e o limite dos laços vindo de `uLoops`.
