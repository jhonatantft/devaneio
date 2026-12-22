# Devaneio

Jogos 3D que abrem no navegador, sem instalar nada.

**[Abrir o catálogo](https://jhonatantft.github.io/devaneio/)**

![O catálogo de jogos](catalogo/cartaz.jpg)

| Jogo | O que é | Controles | Baixa ao abrir |
|---|---|---|---|
| [Ladeira](https://jhonatantft.github.io/devaneio/#ladeira) | Corrida de carrinho de rolimã numa cidade de massinha, do alto do morro até a praia. | Teclado, controle ou toque | Menos de 1 MB |
| [Sal e Ferro](https://jhonatantft.github.io/devaneio/#sal-e-ferro) | Ação em terceira pessoa com uma âncora na corrente. Visual realista, pede uma boa placa de vídeo. | Teclado e mouse | 36 ou 58 MB, conforme a tela |
| [Peleja](https://jhonatantft.github.io/devaneio/#peleja) | Luta com cara de xilogravura de cordel. O facão parte tudo o que toca. | Teclado, controle ou toque | Menos de 1 MB |

## Rodar no seu computador

Os jogos usam módulos JavaScript, então precisam de um servidor local. Não há etapa de build.

```bash
python3 -m http.server 8000
```

Depois abra http://localhost:8000.

## Como está organizado

```
index.html          o catálogo
catalogo/           estilo, código, imagens e clipes do catálogo
ladeira/            cada jogo tem a sua pasta e também abre sozinho
sal-e-ferro/
peleja/
comum/              Three.js e o link de volta, usados por todos os jogos
ferramentas/        compressão de malhas e texturas, e a letra da marca
```

No Sal e Ferro, `arte/` guarda os scripts de Blender que modelam e assam tudo. Eles exportam arquivos grandes, que
`ferramentas/comprime-malhas.mjs` e `ferramentas/comprime-texturas.py` reduzem de 206 para 58 MB. Para comparar as duas
qualidades de textura, abra o jogo com `?q=alta` ou `?q=leve`.

## Pôr um jogo novo no catálogo

1. Coloque o jogo em `<id>/`, na raiz, com caminhos relativos.
2. Ponha `<script src="../comum/volta.js"></script>` na página e um link `<a href="../" data-catalogo>Catálogo</a>` no menu e na pausa.
3. Acrescente um item em `catalogo/jogos.js`. O começo do arquivo diz quais imagens criar em `catalogo/<id>/`.

## Licença

[MIT](LICENSE), para tudo o que está aqui: código, personagens, modelos, texturas, imagens, vídeos, músicas, sons e
textos. Pode usar, mudar e vender, desde que mantenha o aviso de direitos autorais e o texto da licença.

O [Three.js](https://threejs.org), em `comum/three.module.js`, é de seus autores e também é [MIT](comum/three-LICENSE).
