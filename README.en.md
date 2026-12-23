# koukaniFX

[日本語](README.md) ・ English ・ [简体中文](README.zh-CN.md) ・ [한국어](README.ko.md)

Generate hand-drawn-style 2D anime effects (explosions, fire, water, lightning, slashes and more) endlessly, using nothing but math in your browser. No generative AI video and no image assets.

**[Open in your browser](https://852wa.github.io/koukaniFX/?lang=en)** ・ **[Sample video (70 s)](https://852wa.github.io/koukaniFX/media/demo.mp4)**

![Trying out palettes in koukaniFX](media/preview.gif)

> The sample video and some effects contain bright light and black-and-white flashing.

## Features

- **20 types, 4,480 motions**: explosion, fire, splash, lightning, flash, slash, smoke, charge→release, fire pillar, beam, tornado, ground crack, fireworks, ice, electrify, spatter, dash dust, focus lines, sparkle, magic circle
- **6 transitions, 600 variations**: fire, water, ink, lightning, slashes or smoke cover the screen and clear to reveal the next scene. Choose from 10 ways in × 10 ways out, plus the hold length. The app shows which frames are fully covered and previews them over sample scenes A→B. The After Effects script adds a marker at the cut point
- **Stacking and sequences** (off by default): turn on "Stack effects" to layer up to 6 cels and time them with bars on a timesheet. Drag on the canvas to move, resize and rotate. Stack only the same type (each cel gets a different motion) or mix types. "Build a sequence" offers 8 ideas, drawn from 8 same-type or 12 mixed-type patterns
- **Roll**: pick from 8 candidates, then refine with "Similar ideas". "Mix types" lines up different effects
- **Palettes**: 15 multicolor sets and 10 two-tone sets, including black and white, inverted, and green screen. Every color can be changed
- **Motion builder**: combine an entrance (fall and hit, bounce along…), a path (spiral outward, rise and umbrella…) and an ending (sucked to a point, crumble down…). Each effect has 16 entrances × 14 paths = 224 motions, plus 7 endings and a set of classic motions
- **Timing and deformation**: exposure on 1s, 2s, 3s or easing, time curves, bursts, twist, spin, impact frames
- **Export**: ZIP of transparent PNG frames (up to 1920×1080, 24 fps) with an After Effects import script, optionally split per cel; or a sprite sheet with a JSON file listing how long each drawing is held
- **Recipes**: copy the settings as text and reproduce the same drawing any time. Recipes work across display languages
- **Languages**: Japanese, English, Simplified Chinese and Korean. Follows your browser at first; switch at the top right

You need a browser with WebGL2. Everything runs locally, and your drawings and settings are never sent anywhere (Google Fonts is loaded to display text).

## Run it locally

No build step. Run `python -m http.server` in the folder and open the address it shows.

| File | Role |
|---|---|
| `fx-core.js` | WebGL2 renderer: shading, outlines, two-tone, glow |
| `fx-lib.js` | The 8 basic types, palettes, timing, deformation, rolls |
| `fx-more.js` | The 12 additional types. Add your own with `FXLib.add()` |
| `fx-motion.js` | Motion builder: 16 entrances, 14 paths, 7 endings, and how each effect draws them |
| `fx-trans.js` | Transitions: ways to cover and reveal |
| `fx-cut.js` | Cel stacking and sequence patterns |
| `i18n.js` | Translation table and language switch |
| `app.js` | Interface and export |

## License

The code is licensed under the [Apache License 2.0](LICENSE).

Images and videos you export carry no license. Use them freely, including commercially. No credit needed.
