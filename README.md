# Horse of Wisdom

A white horse in a moonlit meadow on an island above the clouds. You walk it through the grass, and now and then it turns into the night sky.

It is one web page with no server and no build step needed to view it. Everything is drawn live: the horse, the grass, the mountains, the sky and the sound.

![The arch at the edge of the world](docs/arch.jpg)

## Try it

Open `site/index.html` in a desktop browser with WebGL. That is all. To put it online, upload the `site` folder to any static host, such as GitHub Pages, Vercel or Netlify.

## How to walk

| | Computer | Phone or tablet |
|---|---|---|
| Walk | W A S D (or the arrow keys), relative to the camera. Hold to trot, Shift to gallop | Drag from any point, the way you want it to go. A short drag walks, a longer one trots, a long one gallops |
| Look around | Drag with the mouse | Two fingers |
| Closer or further | Wheel, or + and - | Pinch |
| Greet the horse | Click it | Tap it |
| Wisdom | The button, or Space | The button |
| Clear a line of wisdom | Click, Esc, or walk on | Tap, or walk on |

Let go of the controls and, after a few seconds, the horse is its own again: it grazes and wanders a little.

The meadow is an island floating over a sea of cloud, with a range of snowy mountains rising out of the cloud to the east, south and west. To the north there is open sky, the moon, and the waterfall. There is a pond, a stream that runs from it and falls over the north edge, a hill of standing stones, firs along the rim, a lantern gate that changes the colours of the sky, and a round arch at the rim that begins a transformation when you walk through it. Left alone for half a minute the horse lies down and dozes; any movement or Wisdom gets it up again.

The page opens with a short glide in from over the clouds (shorter on later visits, none with reduced motion); any click or key skips it. P hides everything for a photo, and P again saves it.

## The thirteen transformations

A gallop through the stars. A constellation. The great moon. An aurora. The galaxy inside its eye. Still water with the sky below. An eclipse. A ringed planet rising. A whole year in one night. Fireflies that become a galaxy. A meteor storm. The herd that ran here before. Wings.

The first is always the gallop through the stars; after that they come in a random order, each once before any repeats. Each one starts wherever you are standing and gives the meadow back as it was. Afterwards a line from a philosopher appears. A line marked "after" someone is a paraphrase, not a quotation.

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
| `src/main.js` | The loop, input, the opening glide, and what happens when |
| `src/lead.js` | Leading the horse, and the camera that follows |
| `src/visions.js` | The transformations, one short script each |
| `src/horse.js`, `src/hair.js` | The horse: coat, eyes, mane, tail, movement, lying down |
| `src/rest.js` | When it lies down and gets up |
| `src/world.js`, `src/props.js`, `src/water.js` | Land, grass, cloud sea, distant range, trees, gate, arch, stones, pond |
| `src/island.js` | The rock under the island, its roots and drifting stones, the stream and the waterfall |
| `src/glsl.js` | The shape of the land, written once for both the graphics card and the horse's feet |
| `src/sky.js`, `src/stage.js` | Stars, nebula, planets, moon; lights, camera and rendering |
| `src/herd.js`, `src/wings.js` | The ghost herd and the flight |
| `src/audio.js`, `src/music.js` | Wind, leaves, water, the cloud sea and hooves; the music, composed as it plays |
| `src/quotefx.js`, `src/button.js` | Text made of starlight (title and quotes), and the Wisdom button made the same way |
| `src/secrets.js`, `src/play.js` | The far islands, and a few things left to be found |
| `src/quotes.js` | The lines of wisdom and their sources |
| `mesh.py`, `tools/`, `pack.py` | The sculpting that turns the base model into `site/horse-data.js` |

To rebuild the horse itself: `python3 mesh.py 1 && node clips.mjs && python3 pack.py && npm run build`. That needs Python with numpy, scipy and Pillow, and gcc.

`test/` holds the scripts used to check it: `real_input.py` plays the page with a real mouse or touch, `reset.js` confirms that every transformation puts the meadow back, `controls.js` checks the keys, mouse looking and touch leading, `text.sh` films the starlight text, `lie.js` the lying down, `sound.js` renders ten minutes of sound offline and checks it, and `places.sh` and `film.sh` take pictures. The Python ones need Playwright for Python; `cap.mjs` runs the JavaScript ones with Node Playwright: `node test/cap.mjs test/app.html 960 540 "<script>" -`.

## If it runs slowly

The page lowers its own detail in steps when frames take too long. It was built and tested without a graphics card, so real frame rates have not been measured.

## Credits

- Horse skeleton, the walking, galloping, lying-down (`lay-to-idle`) and sleeping clips, and the base model the horse was sculpted from: [Mesh2Motion](https://mesh2motion.org), CC0.
- [three.js](https://threejs.org), MIT licence, included in `site/three.js`.
- Text is set in Times New Roman where the device has it, and otherwise in Tinos by The Tinos Project Authors, a free font with the same letter widths, SIL Open Font License 1.1, served from `site/fonts/` with its licence file.
