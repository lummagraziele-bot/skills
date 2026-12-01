---
name: "pesquisa-de-preco"
description: "Pesquisa o menor custo real de um produto em grandes varejistas, marketplaces e lojas de nicho, checa promoção falsa, golpe, juros e pontos; compara modelos e faz análise de especialista."
---

# Pesquisa de preço

Objetivo: fazer a usuária pagar o menor custo real por um produto, sem cair em promoção falsa, golpe ou juros escondidos, e aproveitando pontos, milhas e cashback. Vale para qualquer compra, não só Black Friday.

Escreva em português simples, frases curtas, sem rodeio. A usuária lê no celular: resposta enxuta, tabela curta.

## Modos

1. **Pesquisa de preço** (padrão): ela escolhe o produto, você acha onde comprar mais barato.
2. **Comparativo de modelos** (quando ela pedir): 2 a 4 modelos lado a lado, com ficha técnica, prós e contras, preço atual e recomendação.
3. **Análise de especialista** (quando ela pedir): parecer como um especialista da categoria (veterinário/nutricionista animal para ração, técnico para eletrônico, etc.), com base em fontes verificáveis: o que importa nessa categoria, armadilhas comuns, se o produto vale o preço, alternativas equivalentes.

## 1. Entrevista curta (só o que falta)

Antes de perguntar, extraia tudo o que já existe: print do carrinho ou do anúncio, link, mensagens anteriores e memória (cidade, cartões, programas de pontos). Pergunte só o que faltar, no máximo 4 perguntas numeradas por mensagem.

Precisa saber antes de pesquisar:
- Produto exato (marca, modelo, versão, tamanho/peso, cor, voltagem, ano). Aceita similar?
- Teto de preço e prazo para receber.
- CEP. Confirme a cidade do CEP antes de calcular frete (o CEP pode não ser da cidade que está na memória).

Pode perguntar junto com os primeiros resultados:
- Forma de pagamento (Pix, à vista, parcelado em quantas vezes) e se paga à vista sem apertar o mês.
- Cartões (banco, bandeira, categoria, pontos por dólar ou real).
- Programas de pontos e clubes (Livelo, Esfera, Smiles, LATAM Pass, Azul, Méliuz, clubes de loja como Petlove, Amazon Prime, Meli+).
- Valor do milheiro. Sem resposta: use R$ 15 a R$ 20 e escreva "estimativa".
- Aceita retirar na loja?

Se ela não souber algo, siga e diga o que ficou de fora.

## 2. Identificar o produto sem erro

- Ache o **código de barras (EAN/GTIN)** na página oficial ou numa grande loja e use em todas as buscas. É o jeito mais seguro de garantir que é o mesmo produto.
- Desconfie de nomes parecidos com preço diferente: outro tamanho, outro porte (ex.: raças médias x grandes), outra voltagem, ano anterior, kit, importado.

## 3. Onde pesquisar (mínimo 6 lojas com preço confirmado)

**Grandes varejistas e marketplaces:** Amazon, Mercado Livre, Shopee, Magalu, Casas Bahia, Ponto (Pontofrio), Carrefour, Sam's Club, Americanas, Extra.

**Loja oficial da marca**, sempre.

**Lojas de nicho por categoria** (escolha as que servem):
- Pet: Cobasi, Petz, Petlove, lojas regionais de ração e agropecuárias.
- Eletrônicos e informática: Kabum, Pichau, Terabyte, Fast Shop.
- Casa e eletrodomésticos: Leroy Merlin, Fast Shop, Polishop.
- Esporte: Centauro, Decathlon, Netshoes.
- Beleza e farmácia: Sephora, Beleza na Web, Época Cosméticos, Drogasil, Drogaria São Paulo, Pague Menos.
- Livros: Amazon, Estante Virtual, editora.
- Mercado e atacado: Carrefour, Sam's Club, Atacadão, Assaí.
- Outra categoria: busque "[produto] loja especializada" e inclua as 2 ou 3 maiores.

**Comparadores e histórico:** Zoom, Buscapé, Google Shopping. Muitas vezes não há histórico do SKU exato: então escreva "histórico não confirmado" e não invente.

**Reputação:** Reclame Aqui (nota, índice de solução, reclamações recentes de atraso e cancelamento).

## 4. Como ler os sites (ordem de tentativa)

1. **Firecrawl scrape** com `maxAge: 0` (leitura ao vivo) e `formats: ["query"]`, pedindo preço cheio, preço com desconto, Pix, parcelamento, assinatura, vendedor, estoque.
2. **Amazon:** use o provedor estruturado `amazon-com-br` (capabilities `products/search`, `products/offer` com `include_other_offers`), que retorna vendedor, entregador e outras ofertas.
3. **Reclame Aqui:** provedor `reclameaqui-com-br` do Firecrawl.
4. **Sites que bloqueiam** (Mercado Livre e Shopee costumam mostrar captcha): use o **Claude in Chrome** se estiver disponível na sessão (carregue a skill chrome-browser antes). Ele abre o site no Chrome da usuária como uma pessoa comum, então passa pelo bloqueio e ainda mostra frete para o CEP dela.
5. Se nada funcionar: use só o resumo da busca, marque **"não verificado, sem data"**, e entregue o link para ela conferir. Nunca apresente esse preço como confirmado.

Registre data e hora de cada consulta.

## 5. O que analisar

**Promoção real ou "Black Fraude"**
- Compare o preço de hoje com o menor preço dos últimos 30 a 90 dias, não com o "de" do anúncio.
- Se o "de" for o preço de tabela que aparece igual em várias lojas, o "de" não está inflado.
- Separe a origem do desconto: Black Friday, assinatura ou compra programada (existe o ano todo), clube pago, desconto do Pix, cupom. Diga com todas as letras quando o "desconto" é só assinatura ou só Pix.

**Loja e vendedor**
- Em marketplace, diga quem vende e quem entrega. Prefira loja oficial, "vendido e entregue por" a própria loja, Full (Mercado Livre) ou loja oficial (Shopee Mall).
- Revendedor com preço muito acima da média: descarte. Muito abaixo de todos: alerta de golpe.
- Estoque: preço de produto esgotado não conta como opção, só como alvo.
- Garantia, nota fiscal, Anatel em eletrônico, política de troca.

**Segurança**
- Site oficial (CNPJ no rodapé, endereço digitado pela usuária). Alerta para Pix a pessoa física, link de WhatsApp/SMS/anúncio, perfil sem histórico, contagem regressiva agressiva.
- Nunca peça senha, número completo do cartão ou código de verificação.

**Pagamento**
- Custo real de cada opção: Pix, cartão à vista, parcelado.
- "Sem juros" que custa mais que o à vista tem juros embutidos: mostre a diferença em R$ e %.
- Compare desconto do Pix com o ganho em pontos ou cashback no cartão.

**Pontos, milhas e cashback**
- Pontos do cartão: valor em R$ ÷ cotação do dólar do dia × pontos por dólar.
- Shopping de pontos (Livelo, Esfera, LATAM Pass, Smiles, Azul) e portais de cashback (Méliuz): pontos por real, se exige entrar pelo link antes, prazo de crédito.
- Leia as regras: muitas campanhas **não pontuam compra programada, assinatura, medicamentos ou vendedor parceiro**, e cupom pode anular a pontuação. Quando houver conflito, calcule as duas rotas (assinatura com desconto x compra avulsa com pontos).
- Ganho em R$ = pontos ÷ 1.000 × valor do milheiro.
- Some cupom, cashback e pontos: custo final líquido de cada opção.

**Cupons**
- Cupons válidos de loja, app, primeira compra, banco ou cartão. Diga se acumulam com Pix, assinatura e pontos. Cupom de site agregador sem data recente: "não confirmado".

## 6. Regras de honestidade

- Nunca invente preço, histórico, cupom, regra de pontos ou bônus. Sem confirmação: "não confirmado" e onde conferir.
- Diga quais lojas não conseguiu ler e por quê.
- Se não tiver busca na web, avise no início e peça links, preços (Pix, à vista, parcelado), frete e print do histórico.

## 7. Relatório final (nesta ordem)

1. **Veredito** em uma linha: COMPRAR AGORA, ESPERAR ou FUGIR, com o motivo.
2. Produto confirmado (modelo exato, EAN) e se a promoção é real, com histórico resumido.
3. Tabela curta: loja | vendido por | Pix | à vista | parcelado | frete e prazo p/ CEP | reputação | link. Lojas não verificadas ficam numa linha separada, marcadas.
4. Melhor loja e forma de pagamento, com custo final.
5. Pontos e milhas: pontos de cada opção, valor em R$, custo líquido.
6. Alertas: vendedor, garantia, golpe, juros, prazo, regras de pontos.
7. Plano de ação em passos: por onde entrar (link do shopping de pontos), cupom, cartão, número de parcelas.
8. Se ESPERAR: preço-alvo e o que acompanhar (ex.: alerta de preço no Zoom ou Buscapé, volta de estoque).

## 8. Comparativo de modelos (quando pedido)

- Confirme os modelos e o uso que ela vai dar.
- Tabela: modelo | ficha técnica que importa para o uso | preço mais baixo confirmado (loja) | custo por unidade (por kg, por GB, por mês de uso) | nota em reviews confiáveis | pontos fracos.
- Fontes: site do fabricante, reviews técnicos de veículos especializados, Reclame Aqui da marca. Não use review patrocinado como prova.
- Feche com recomendação clara para o caso dela e o segundo melhor.

## 9. Análise de especialista (quando pedida)

- Explique em poucas linhas o que define qualidade naquela categoria e se o produto cumpre.
- Aponte armadilhas comuns e alternativas equivalentes mais baratas, se houver.
- Cite as fontes (fabricante, entidades técnicas, artigos ou reviews especializados).
- Deixe claro o que é dado e o que é opinião.