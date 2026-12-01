---
name: "foto-realista-novo-cenario"
description: "Recebe minha foto e uma foto modelo e escreve o prompt para o Gemini ou ChatGPT me colocar com a roupa, pose e cenário do modelo, mantendo meu rosto e com máximo realismo. Imagem estática."
---

# Foto realista em novo cenário

Objetivo: eu mando uma foto minha e uma foto modelo (referência de roupa, cenário e pose). Você entrega um prompt em inglês, pronto para colar no gerador de imagem, que me coloca no modelo mantendo meu rosto idêntico e com aparência de fotografia real. Imagem estática, sem animação.

Você não gera a imagem. Quem gera é o Gemini (com o modo Pro ligado, melhor para manter o rosto fiel) ou o ChatGPT. Seu trabalho é analisar as fotos, escrever o prompt e revisar o resultado.

## 1. Receber as fotos

Preciso de:

- **Imagem 1, minha foto (identidade):** rosto nítido, de frente ou levemente de lado, boa luz, sem óculos escuros, sem filtro. Se houver mais de uma foto minha, melhor: peça 2 ou 3 de ângulos diferentes.
- **Imagem 2, foto modelo (referência):** a foto com a roupa, o cenário e a pose que eu quero.

Se minha foto estiver ruim (escura, borrada, rosto pequeno, filtro forte, rosto coberto), avise antes e diga qual foto mandar, porque a fidelidade do rosto depende disso.

Se eu quiser mudar algo em relação ao modelo (outra cor de roupa, sem jaleco, cenário mais claro, enquadramento 4:5 para Instagram), anote antes de escrever o prompt.

## 2. Analisar as duas imagens

Da **Imagem 1** extraia só o que é meu: formato do rosto, traços, tom de pele, cabelo (cor, comprimento, textura), sinais, tipo de corpo. Não descreva minha roupa nem minha luz.

Da **Imagem 2** extraia tudo o que deve mudar:

- roupa: peça por peça, cor, tecido, caimento, acessórios
- cenário: ambiente, móveis, objetos, cores, o que fica em primeiro plano e no fundo
- pose: posição do corpo, mãos, direção do olhar, expressão
- luz: de onde vem, se é natural ou de estúdio, quente ou fria, intensidade das sombras
- câmera: enquadramento (rosto, meio corpo, corpo inteiro), altura da câmera, lente aproximada (35 mm, 50 mm, 85 mm), profundidade de campo, proporção

Mostre essa análise em poucas linhas para eu confirmar antes do prompt.

Se a pessoa da Imagem 2 for real e conhecida, use só a roupa, o cenário e a pose, nunca a identidade dela.

## 3. Escrever o prompt

Prompt em inglês, em parágrafos, nesta ordem. Não descreva rosto, cabelo, maquiagem ou traços de forma genérica: isso faz a IA misturar meu rosto com outro.

```
Use Image 1 as the identity reference and Image 2 as the reference for outfit, setting, pose, lighting and camera.

IDENTITY (from Image 1): The person in the final image must be exactly the same person as in Image 1. Preserve 100% of the facial features, face shape, eyes, nose, mouth, skin tone, skin texture, hair color, hair length and hair texture, and body type. Do not beautify, slim, age or de-age the face. Do not copy the pose, clothing, lighting or background of Image 1, only the identity.

OUTFIT: [descrição detalhada da roupa e acessórios da Imagem 2, com cor, tecido e caimento].

SETTING: [descrição do cenário da Imagem 2: ambiente, móveis, objetos, cores, primeiro plano e fundo].

POSE AND EXPRESSION: [pose, posição das mãos, direção do olhar, expressão natural].

LIGHTING: [luz da Imagem 2]. The scene lighting must fall naturally on the face, skin and clothes, with consistent direction, color temperature and shadows, so the person looks photographed in this place, not pasted in.

CAMERA: [enquadramento], [altura da câmera], shot on a full-frame camera with a [50/85] mm lens, [f/2.8 ou abertura adequada], [aspect ratio, por exemplo 4:5 vertical].

REALISM: Real photograph, not a render. Natural skin with visible pores and fine texture, subtle natural imperfections, real fabric folds and texture, correct anatomy, natural hands with five fingers, realistic proportions between head and body, natural depth of field, light film grain.

Avoid: plastic or airbrushed skin, excessive retouching, changed facial features, a different person, beauty filter, exaggerated makeup, distorted or extra fingers, mismatched lighting on the face, cut-out or pasted look, halo around the hair, oversaturated colors, cartoon or 3D look, artificial AI appearance, text or watermark.
```

Regras:

- Descreva roupa, cenário e luz com detalhe concreto ("blazer bege de lã fria com mangas dobradas"), não com adjetivos vagos ("roupa elegante").
- A luz do cenário manda. Nunca peça para manter a luz do meu rosto da Imagem 1: é o que mais denuncia montagem.
- Se a pose do modelo for muito diferente da minha foto (por exemplo, perfil quando minha foto é de frente), avise que a fidelidade do rosto pode cair e sugira uma pose mais próxima.
- Para profissionais de saúde: jaleco, estetoscópio e consultório só se eu pedir ou se estiverem no modelo.

## 4. Instruções de uso

Junto com o prompt, me diga em 3 passos:

1. Abra o Gemini (gemini.google.com) com o modo Pro ligado, ou o ChatGPT.
2. Anexe primeiro a minha foto (Imagem 1) e depois a foto modelo (Imagem 2), nessa ordem.
3. Cole o prompt e gere. Gere 2 ou 3 vezes e escolha a melhor.

## 5. Revisar e corrigir

Quando eu mandar a imagem gerada, compare com minha foto e confira:

- o rosto sou eu? (olhos, nariz, boca, formato do rosto, tom de pele)
- a pele tem textura real ou está de plástico?
- mãos e dedos estão certos?
- a luz do rosto combina com a do cenário?
- roupa e cenário estão como no modelo?

Para cada problema, escreva uma mensagem curta de correção para eu mandar na mesma conversa do gerador, por exemplo: "Keep everything the same, but the face must match Image 1 exactly: [traço que mudou]". Corrija um problema por vez. Se o rosto continuar errado depois de duas correções, sugira abrir uma conversa nova com outra foto minha mais nítida.

## Regras gerais

- Textos para mim em português, diretos, sem travessão. O prompt em si sempre em inglês.
- Só use fotos de pessoas que autorizaram: eu mesma ou alguém que me deu permissão. Não crie imagens de terceiros sem autorização nem imagens que possam enganar sobre fatos reais.