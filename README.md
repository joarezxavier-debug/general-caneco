# General / Caneco

Marcador de pontos do jogo de dados General, para 2 a 8 pessoas em um só celular. Os dados são de verdade: o app só marca.

## Rodar

```
npm start   # http://localhost:8000
npm test    # testes das regras
```

Sem dependências e sem etapa de build. Para publicar, use o GitHub Pages apontando para a raiz da branch `main`.

## Arquivos

- `game.js`: regras, em funções puras. É o que os testes cobrem.
- `app.js`: telas, toques, som e o que fica salvo no aparelho.
- `monsters.js`: os 12 monstrinhos em SVG.
- `sw.js`: funcionamento sem internet. Arquivo novo precisa entrar na lista `FILES`.

Nomes, vitórias e a partida em andamento ficam só no `localStorage` do aparelho.

A fonte Fredoka é distribuída sob a licença em `fonts/LICENSE-Fredoka.txt`.
