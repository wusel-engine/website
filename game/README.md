# The little game

"Wusel in the Woods" (German: "Waldwusel"): a teaser for the page `/play`. One small piece of land, three houses to build, 30 boards are
the goal, about four minutes, and then the way to the download. Rules, words and pictures are our own; nothing of any original game is in
it. Plain JavaScript, no library, no build tool beyond a script that puts the modules into one file.

## Putting it into the site

Everything the site needs is in `game/dist/`:

| File | For |
|---|---|
| `play.js` | the game, one file (`<script src defer>`; on the page `/play` only) |
| `play.css` | its look, all classes begin with `wg` |
| `play-still.avif`, `.webp` | the first picture: there at once, also without JavaScript |
| `play-still-wide.avif`, `.webp` | the same for wide windows |
| `play-land.avif`, `play-atlas.avif` | the pictures, loaded by the game |
| `play-land.webp`, `play-atlas.webp` | the same for browsers without AVIF; loaded only there |

The page needs one element. The picture in it is shown until the game is ready, and stays if there is no JavaScript:

```html
<div data-game class="wg" data-land="…/play-land.avif" data-land2="…/play-land.webp"
     data-atlas="…/play-atlas.avif" data-atlas2="…/play-atlas.webp" data-get="/de/download">
  <picture>
    <source media="(min-aspect-ratio: 1/1)" type="image/avif" srcset="…/play-still-wide.avif">
    <source media="(min-aspect-ratio: 1/1)" srcset="…/play-still-wide.webp">
    <source type="image/avif" srcset="…/play-still.avif">
    <img src="…/play-still.webp" alt="play-still" fetchpriority="high">
  </picture>
</div>
<noscript><p>play-nojs</p></noscript>
```

- The addresses are free (names with a mark of the contents are fine): the game reads them from the attributes.
- `data-get` is the download page in the visitor's language; a button and the end of the game lead there.
- The language comes from `<html lang>`: en, de, es, fr, ru, zh-Hans, pl. The words of the game are in `words.js`.
- The page's text is in the site's own `words/*.toml` (`play-…`). The game says du, tu and tú; in Russian вы, as the site does.
- At the end the game makes its element higher (`min-height`) if the last message has no room under the land.
- Privacy: the game keeps nothing and sends nothing. No cookie, no `localStorage`.
- Content policy: `script-src 'self'; style-src 'self'; img-src 'self'` are enough. No eval, no inline script or style.
- Layout: held upright, the land is above and the buttons below; in windows wider than high the buttons stand beside it.
- Height: the game is as high as the window, at most 60rem. `--wg-room: 4rem` on it leaves so much of the window to the page, so
  that people can scroll past it. `--wg-back` is the colour around the land, or
  `transparent`: then the page's own `background` of the element is seen (the still pictures are transparent there, too).
- No time goes by while the tab is hidden or the game is scrolled out of sight. `prefers-reduced-motion` is respected.

## Working on it

```
deno run -A game/test.mjs [part of a name …]      # the rules without a browser; also: node game/test.mjs
deno run -A game/tools/bundle.mjs                 # modules -> dist/play.js, and all sizes
deno run -A game/tools/look.mjs dev/play.html OUT 390x844@2touch run:60 wait:2 shot:one    # headless Chromium, see its head
```

| File | What |
|---|---|
| `sim.js` | the rules: whole numbers, ten ticks a second, the same seed gives the same game; the state is a plain object |
| `land.js` | the piece of land, made by `tools/land.mjs` |
| `view.js` | draws a state, never changes it |
| `play.js`, `play.css` | the page: buttons, hints, fingers, keys |
| `words.js` | seven languages |
| `atlas.js` | where each picture lies; made by `tools/pack.py` |
| `art/` | the Blender scripts the pictures come from |

The pictures: `art/*.py` render with Blender 4.5 and the project's own art kit (`ENGINE_ART` names its folder); then
`python game/tools/pack.py RAWFOLDER` (Pillow 11.3 or newer, numpy) makes `dist/play-land.*`, `dist/play-atlas.*` and `atlas.js`, and
`python game/tools/still.py PHONE.png WIDE.png` makes the still pictures from two pictures of the running game (its head says how).
