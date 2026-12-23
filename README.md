# Devaneio

3D games that open in the browser, nothing to install. In English and Portuguese.

**[Open the catalog](https://jhonatantft.github.io/devaneio/)**

![The game catalog](catalog/poster.jpg)

| Game | What it is | Controls | Download on opening |
|---|---|---|---|
| [Sal e Ferro](https://jhonatantft.github.io/devaneio/#sal-e-ferro) | Third-person action with an anchor on a chain. Realistic look, asks for a good graphics card. | Keyboard and mouse | 36 or 58 MB, depending on the screen |
| [Vitral](https://jhonatantft.github.io/devaneio/#vitral) | Stylish sword fighting in a cathedral at night, against figures who stepped down from the stained glass windows. | Keyboard, gamepad or touch | Under 1 MB |
| [Vertigem](https://jhonatantft.github.io/devaneio/#vertigem) | Swinging and diving through an endless city printed like a comic book, after a dragon that steals its inks. | Keyboard, gamepad or touch | Under 1 MB |
| [Avesso](https://jhonatantft.github.io/devaneio/#avesso) | A raft on a planet made of sea, and a button that turns the whole world inside out. | Keyboard, gamepad or touch | 1.4 MB |
| [Ladeira](https://jhonatantft.github.io/devaneio/#ladeira) | A downhill race in homemade karts through a town made of clay, from the hilltop to the beach. | Keyboard, gamepad or touch | Under 1 MB |
| [Peleja](https://jhonatantft.github.io/devaneio/#peleja) | A fight that looks like a Brazilian cordel woodcut. The machete splits whatever it touches. | Keyboard, gamepad or touch | Under 1 MB |

## Run it on your computer

The games use JavaScript modules, so they need a local server. There is no build step.

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## How it is organized

```
index.html          the catalog
catalog/            styles, code, images and clips of the catalog
sal-e-ferro/        each game has its own folder and also opens by itself
vitral/
vertigem/
avesso/
ladeira/
peleja/
shared/             Three.js, the language switch, the way back and the author's signature, used by every game
tools/              mesh and texture compression, and the brand lettering
```

In Sal e Ferro, `art/` holds the Blender scripts that model and bake everything. They export large files, which
`tools/compress-meshes.mjs` and `tools/compress-textures.py` bring down from 206 to 58 MB. To compare the two texture
qualities, open the game with `?q=high` or `?q=low`.

In Avesso, `js/space.js` is the trick: every point of the planet passes through one special conformal map, on the CPU and
in the shaders. Nothing is modeled twice, and shapes survive the turn because the map keeps angles.

In Vitral, `js/base.js` holds the light: every material, the floor and the air ask the painted windows what color reaches them, so
the glass on the wall is the glass on the ground. Enemies are bodies cut into flat panes by `js/sculpt.js`, and the panes that
fall off really are missing.

In Vertigem, `js/print.js` is the printing press: it takes the 3D picture apart into plates, moves them out of register, and
puts dots, hatching and ink lines back on. The city never ends because `js/city.js` invents each block from its address.

## Languages

Code, comments and file names are in English. What the player reads exists in English and Portuguese: each game keeps
its texts in `js/text.js`, and the catalog in `catalog/text.js` and `catalog/games.js`. The language follows the browser,
the PT | EN switch, or `?lang=en` and `?lang=pt` in the address.

## Add a game to the catalog

1. Put the game in `<id>/`, at the root, with relative paths.
2. Add `<script src="../shared/back.js"></script>` to the page and a `<a href="../" data-catalog>Catalog</a>` link to the menu and the pause screen.
3. Write its texts in both languages with `texts()` from `shared/lang.js`.
4. Add an item to `catalog/games.js`. The top of that file says which images to create in `catalog/<id>/`.

## License

[MIT](LICENSE), for everything here: code, characters, models, textures, images, videos, music, sounds and texts. Use it,
change it and sell it, as long as you keep the copyright notice and the license text.

[Three.js](https://threejs.org), in `shared/three.module.js`, belongs to its authors and is also [MIT](shared/three-LICENSE).
