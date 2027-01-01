# Seattle Property Operations

Static website for Seattle Property Operations, operated by Lavnoa LLC.

The site is plain HTML, CSS, and JavaScript. No build step is required to deploy it.

The homepage hero lazy-loads a Gaussian splat scene after first paint. If WebGL is unavailable, the visitor prefers reduced motion, or the device looks low-end, the page keeps a still poster instead.

## Pages

- `/` Home
- `/services` Services
- `/partners` Partners
- `/about` About
- `/contact` Contact
- `/privacy-policy` Privacy Policy
- `/terms-of-use` Terms of Use

Each inner page is available both as `services.html` and as `services/index.html`, so hosts that use either pretty URLs or directory indexes can serve `/services`.

## Local preview

```bash
python3 -m http.server 43123
```

Then open http://127.0.0.1:43123.

## Deploy as static files

Upload the repository root, or copy these files to any static host:

- `index.html`, `services.html`, `partners.html`, `about.html`, `contact.html`, `privacy-policy.html`, `terms-of-use.html`, `404.html`
- matching folders with `index.html`
- `styles.css`, `site.js`, `hero.js`, `favicon.svg`, `apple-touch-icon.png`, `robots.txt`, `sitemap.xml`
- `assets/hero/` and `vendor/spark.module.js`

`vercel.json` enables clean URLs on Vercel. `_redirects` maps the same paths on Netlify.

For GitHub Pages, publish from the `main` branch root. The repository includes `CNAME` (`sposeattle.com`) and `.nojekyll`.

## Homepage 3D hero

The hero loads `/assets/hero/scene.spz` with Spark on three.js. The current sample is **Technical_Room** by Adam Havkin (`scanthecity`), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source and conversion notes are in `assets/hero/LICENSE.txt`.

To swap in a Seattle Property Operations scan:

1. Export a web-sized `.spz`, `.ply`, or `.splat`.
2. Replace `/assets/hero/scene.spz`, or change `SCENE_URL` in `hero.js` if the new file uses another extension Spark can read.
3. Replace `/assets/hero/scene-poster.jpg` with a still from the new view. This image is the first-paint and fallback background.
4. If the new scan opens upside down or from the wrong spot, adjust `BASE_POSITION` and `BASE_TARGET` in `hero.js`. Spark scenes often need a 180-degree flip (`quaternion.set(1, 0, 0, 0)`).

### Phone walk-around to a splat

A 1–2 minute phone video is enough for a first mechanical-room scan:

1. Walk a slow loop around the room. Keep the phone moving, overlap each view, and include equipment, walls, floor, and ceiling. Avoid people, screens with private data, and sudden pans.
2. Process the video in [Polycam](https://poly.cam/), [Luma](https://lumalabs.ai/), or [Postshot](https://www.jawset.com/). Export a Gaussian splat (`.ply` or `.spz`).
3. Optional cleanup: open the file in [SuperSplat](https://superspl.at/editor), crop floaters, then export.
4. Compress for the web if needed, for example with PlayCanvas `splat-transform`:

```bash
npx @playcanvas/splat-transform input.ply --filter-nan --filter-harmonics 1 --decimate 380000 cleaned.ply
npx @playcanvas/splat-transform cleaned.ply --spz-version 3 assets/hero/scene.spz
```

Keep the web file well under GitHub's 100 MB file limit. A few megabytes is a better homepage size than a full-resolution master.

## Contact form

The contact form opens the visitor's email app with a message addressed to jason@sposeattle.com. Phone and email are also shown directly on the Contact page.

## Optional regeneration

Page copy lives in the generated HTML. To rewrite the HTML shells from `tools/render_site.py`:

```bash
python3 tools/render_site.py
```
