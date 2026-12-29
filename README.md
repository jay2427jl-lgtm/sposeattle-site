# Seattle Property Operations

Static website for Seattle Property Operations, operated by Lavnoa LLC.

The site is plain HTML, CSS, and JavaScript. No build step is required to deploy it.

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
python3 tools/serve.py
```

Then open http://127.0.0.1:43123.

## Deploy as static files

Upload the repository root, or copy these files to any static host:

- `index.html`, `services.html`, `partners.html`, `about.html`, `contact.html`, `privacy-policy.html`, `terms-of-use.html`, `404.html`
- matching folders with `index.html`
- `styles.css`, `site.js`, `favicon.svg`, `apple-touch-icon.png`, `robots.txt`, `sitemap.xml`

`vercel.json` enables clean URLs on Vercel. `_redirects` maps the same paths on Netlify.

For GitHub Pages, publish from the `main` branch root. The repository includes `CNAME` (`sposeattle.com`) and `.nojekyll`.

## Contact form

The contact form opens the visitor's email app with a message addressed to jason@sposeattle.com. Phone and email are also shown directly on the Contact page.

## Optional regeneration

Page copy lives in the generated HTML. To rewrite the HTML shells from `tools/render_site.py`:

```bash
python3 tools/render_site.py
```
