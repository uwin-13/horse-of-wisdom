# Horse of Wisdom

A white horse in a moonlit meadow. You lead it through the grass with a small light, and now and then it turns into the night sky.

It is one web page with no server and no build step needed to view it. Everything is drawn live: the horse, the grass, the island floating over a sea of cloud, the sky and the sound.

![The arch at the edge of the world](docs/arch.jpg)

## Try it

Open `site/index.html` in a desktop browser with WebGL. That is all. To put it online, upload the `site` folder to any static host, such as GitHub Pages, Vercel or Netlify.

## How to walk

| | Mouse | Touch | Keyboard |
|---|---|---|---|
| Lead the horse, or let it rest | Click it | Tap it | Any arrow or WASD key leads, Esc rests |
| Show it where to go | Move the pointer. Near is a walk, the skyline a trot, the stars a gallop | Touch and hold, or drag | W away from you, S toward you, A and D turn. A tap walks a few steps, holding on trots, Shift gallops. Arrows the same |
| Look around | Drag | Drag while it rests, or two fingers | Drag with the mouse while you hold the keys |
| Closer or further | Wheel | Pinch | + and - |
| Wisdom | The button | The button | Space |

The keys and the mouse take turns: whichever you used last on purpose is in charge. After the keys, the mouse takes over only with a click on the field or a clear sweep, never a nudge.

Leave it alone for about half a minute and the horse lies down in the grass. Ask it to move, or press Wisdom, and it gets up.

There is a pond whose brook runs out along a spit and falls off the edge into the cloud, a hill of standing stones, a fir wood, a lantern gate that changes the colours of the sky, and a round arch at the rim that begins a transformation when you walk through it.

## The thirteen transformations

A gallop through the stars. A constellation. The great moon. An aurora. The galaxy inside its eye. Still water with the sky below. An eclipse. A ringed planet rising. A whole year in one night. Fireflies that become a galaxy. A meteor storm. The herd that ran here before. Wings.

Each one starts wherever you are standing and gives the meadow back as it was. Afterwards a line from a philosopher appears. A line marked "after" someone is a paraphrase, not a quotation.

| | |
|---|---|
| ![The galaxy in the eye](docs/eye.jpg) | ![Flying over the standing stones](docs/wings.jpg) |
| ![Meteor storm](docs/shower.jpg) | ![The ringed planet](docs/giant.jpg) |

## Change it

```
npm install
npm start        # rebuilds as you edit and serves the page, usually at http://localhost:8000
```

| File | What is in it |
|---|---|
| `src/main.js` | The loop, input, and what happens when |
| `src/lead.js` | Leading the horse, and the camera that follows |
| `src/keys.js`, `src/rest.js` | Handing over between keys and mouse; the horse lying down and getting up |
| `src/visions.js` | The transformations, one short script each |
| `src/horse.js`, `src/hair.js` | The horse: coat, eyes, mane, tail, movement |
| `src/world.js`, `src/props.js`, `src/water.js` | Land, grass, mountains, trees, gate, arch, stones, pond |
| `src/island.js` | The rock under the island, hanging roots, drifting stones, the brook and its waterfall, the small islands |
| `src/glide.js` | The opening glide from the cloud sea to the horse |
| `src/glsl.js` | The shape of the land, written once for both the graphics card and the horse's feet |
| `src/sky.js`, `src/stage.js` | Stars, nebula, planets, moon; lights, camera and rendering |
| `src/herd.js`, `src/wings.js` | The ghost herd and the flight |
| `src/audio.js`, `src/music.js` | Wind, leaves, water, hooves, and a slow generated piece for felt piano and strings, all made live |
| `src/quotes.js` | The lines of wisdom and their sources |
| `src/wisdom.js` | The Wisdom button's light travelling to the horse, and the quote gathering out of starlight |
| `mesh.py`, `tools/`, `pack.py` | The sculpting that turns the base model into `site/horse-data.js` |

To rebuild the horse itself: `python3 mesh.py 1 && python3 pack.py && npm run build`. That needs Python with numpy, scipy and Pillow, and gcc.

`test/` holds the scripts used to check it: `real_input.py` plays the page with a real mouse or touch, `reset.js` confirms that every transformation puts the meadow back, `places.sh` and `film.sh` take pictures, and `render_audio.py` with `analyze_audio.py` renders ten minutes of sound offline and measures it. They need Chrome and Playwright for Python.

## If it runs slowly

The page lowers its own detail in steps when frames take too long. It was built and tested without a graphics card, so real frame rates have not been measured.

## Credits

- Horse skeleton, walking and galloping clips, and the base model the horse was sculpted from: [Mesh2Motion](https://mesh2motion.org), CC0. Lying down, resting and getting up are authored on the same bones in `src/rest.js`.
- [three.js](https://threejs.org), MIT licence, included in `site/three.js`.
- Fonts: Alegreya, Alegreya Sans and Cormorant Garamond (SIL Open Font License 1.1), served from `site/fonts/` with their licences beside them.
