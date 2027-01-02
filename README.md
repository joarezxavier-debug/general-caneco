# General / Caneco

Marcador de pontos do jogo de dados General, para 2 a 8 pessoas em um só celular. Os dados são de verdade: o app só marca.

## Regras padrão

Casas de 1 a 6 somam os dados daquele número. As especiais têm valor simples e de mão (no primeiro lance): Fula (três iguais e dois iguais) 20/30, Quadra 30/40, Seguida 40/50, Quina (cinco iguais) 50/80 e General (cinco números 5) 60/100. Os valores podem ser mudados em "Regras".

## Rodar

```
npm start   # http://localhost:8000
npm test    # testes das regras
```

Antes de publicar, rode `npm run release`: é o número da versão que faz os celulares instalados se atualizarem. O teste falha se isso for esquecido.

Sem dependências e sem etapa de build. Para publicar, use o GitHub Pages apontando para a raiz da branch `main`.

## Link de espectador

"Link para acompanhar" publica o placar em `ntfy.sh`, um serviço público e gratuito, sem conta. O conteúdo vai cifrado (AES-GCM) e assinado (ECDSA): o link leva a chave de leitura, nunca a de assinatura. Limites do serviço gratuito: 250 mensagens por dia por conexão e 12 horas de memória. Em `localhost` o app usa um ntfy local na porta 2586.

## Arquivos

- `watch.js`: envio e leitura do link de espectador.
- `vendor/qrcode.js`: gerador de QR code (qrcode-generator 2.0.4, licença MIT).

- `game.js`: regras, em funções puras. É o que os testes cobrem.
- `app.js`: telas, toques, som e o que fica salvo no aparelho.
- `monsters.js`: os personagens em SVG, em temas de 12 (Monstrinhos e Fofinhos), todos originais.
- `sw.js`: funcionamento sem internet. Arquivo novo precisa entrar na lista `FILES`.

Nomes, vitórias, fotos e a partida em andamento ficam no `localStorage` do aparelho. Só saem dele, sem as fotos, se alguém criar o link de espectador.

A fonte Fredoka é distribuída sob a licença em `fonts/LICENSE-Fredoka.txt`.
