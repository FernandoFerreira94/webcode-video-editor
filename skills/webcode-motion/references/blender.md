# Cena 3D no Blender

O padrão da casa são os scripts em `Desktop\WebCode\cenarios-3d\scripts`. Comece por eles, não por um arquivo vazio.

## Lente pelo sentido

| Quero | Lente | Cuidado |
|---|---|---|
| Mostrar o lugar | 18 a 28 mm | as bordas esticam |
| Cena ou produto | 35 a 50 mm | ponto de partida |
| Rosto, a Bolha de perto | 85 a 135 mm | achata o fundo |

Aproximar devagar dá foco; girar em volta apresenta; subir revela o tamanho; câmera parada serve a produto. O foco e o giro miram um
objeto vazio no assunto, para a câmera não perder o alvo.

## Luz

- **Principal, preenchimento e contorno.** O preenchimento fica perto de 30% da principal. O contorno, atrás, separa do fundo.
- **Produto:** principal grande e macia, um contorno de cada lado, fundo em degradê.
- **Fim de tarde:** sol baixo e quente, céu fraco, um pouco de névoa.
- Os valores em watts dependem do tamanho da cena. Acerte olhando o quadro.

## Ordem que economiza render

1. Volumes simples e câmera, em quadro pequeno.
2. Luz com tudo cinza. Se não funciona em cinza, a textura não salva.
3. Material e textura.
4. Animação em baixa, com uma folha de quadros.
5. Render final só depois do OK do Fernando.

Em cada etapa: gere um quadro, olhe, mude **uma** coisa e gere de novo.
