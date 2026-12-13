# Nady — Forest House Portfolio

The personal portfolio of **Dwi Saputra Nady**, frontend engineer at 360&5.
A scroll-driven 3D tour of a moonlit forest cabin, built with [Three.js](https://threejs.org) and
[Vite](https://vite.dev). Each stop on the walk tells part of the story: about, current work,
experience, projects, skills, education and contact.

- **Live:** https://nadysaptra.web.id (also https://personal-website-19016.web.app)
- **First published:** 13 December 2026
- **Detailed build log and design decisions:** [`claude/Feature-forest-house-portfolio-dev-spec.md`](claude/Feature-forest-house-portfolio-dev-spec.md)

---

## Contents

1. [Quick start](#quick-start)
2. [Accounts and services](#accounts-and-services)
3. [Publishing](#publishing)
4. [Updating content](#updating-content)
5. [How it works](#how-it-works)
6. [Things that are easy to break](#things-that-are-easy-to-break)
7. [Maintenance checklist](#maintenance-checklist)
8. [Troubleshooting](#troubleshooting)
9. [Regenerating images and the model](#regenerating-images-and-the-model)
10. [Updating dependencies](#updating-dependencies)
11. [Project structure](#project-structure)
12. [Credits and licences](#credits-and-licences)

---

## Quick start

Requires **Node.js 20 or newer** (built and last deployed with Node 26.8 / npm 11.19).

```bash
npm ci        # installs the exact versions in package-lock.json
npm run dev   # http://localhost:5173
```

Use `npm ci` rather than `npm install` when coming back after a long time: it installs exactly the
versions this site was built and tested with (see [Updating dependencies](#updating-dependencies)).

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Local dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run deploy:preview` | Build, then publish to a temporary preview URL (expires in 7 days) |
| `npm run deploy` | Build, then publish the **live** site |
| `npm run optimize:model` | Rebuild the compressed model from `assets-src/` (only if the source model changes) |

### Versions this was built with

| Tool / package | Version |
| --- | --- |
| Node.js | 26.8.2 (works on ≥ 20) |
| three | 0.187.0 |
| vite | 8.4.0 |
| @fontsource/young-serif, @fontsource/manrope | 5.3.0 |
| @gltf-transform/cli (dev only) | 4.5.1 |
| firebase-tools (global CLI) | 15.39.0 |

Versions are pinned exactly in `package.json` (no `^`), and `package-lock.json` records the rest.

---

## Accounts and services

Everything the site depends on outside this folder. If any of these lapse, part of the site stops working.

| Service | What it's for | Where to manage it | Identifier |
| --- | --- | --- | --- |
| **Firebase Hosting** | Serves the site | https://console.firebase.google.com/project/personal-website-19016 | Project `personal-website-19016`, owned by saputranady@gmail.com |
| **Domain** | nadysaptra.web.id | Your `.web.id` registrar *(fill in: registrar name / renewal date)* | DNS A record points to Firebase (`199.36.158.100`) |
| **EmailJS** | Sends the contact form to your Gmail | https://dashboard.emailjs.com | Service `service_t0787bd`, template `template_upnx4ys`, public key `MaJHkvJ-2foJBvy11` |
| **Gmail** | Inbox that receives form messages | Connected inside EmailJS → Email Services | saputranady@gmail.com |
| **Sketchfab** | Source of the 3D model | https://sketchfab.com/3d-models/forest-house-52429e4ef7bf4deda1309364a2cda86f | By peachyroyalty, CC BY-NC 4.0 |

The EmailJS IDs are public by design (they're visible to anyone who views the page source). They
live in `src/contact.js`. Protect the account with EmailJS's own settings (allowed origins, rate
limits), not by hiding the IDs.

The EmailJS template expects exactly three fields: `from_name`, `reply_to`, `message`. If you
change the template in EmailJS, keep those names or update `src/contact.js` to match.

---

## Publishing

The site is fully static: `npm run build` produces `dist/` (about 2.2 MB). It's set up for
**Firebase Hosting** via `firebase.json` and `.firebaserc`.

### One-time setup on a machine

```bash
npm install -g firebase-tools   # the Firebase CLI
firebase login                  # sign in as saputranady@gmail.com
```

If the CLI was installed long ago, update it first. An old CLI on a newer Node can crash on
start (this happened with v12 on Node 26).

### Publish

```bash
npm run deploy:preview   # optional: check a temporary link first
npm run deploy           # publish the live site
```

Each deploy takes about 30 seconds and goes live immediately on both nadysaptra.web.id and
personal-website-19016.web.app.

**Rolling back:** Firebase console → Hosting → *Release history* → pick an earlier release →
*Roll back*. The history also includes the previous React portfolio (before 13 Dec 2026).

### After each deploy

- Walk the tour once on a laptop and a phone.
- Send yourself one message through the contact form on the live site.
- If you changed the headline or share image, paste the URL into https://www.opengraph.xyz to
  check the link preview.

### Custom domain (only if it ever needs reconnecting)

Firebase console → Hosting → *Add custom domain* → `nadysaptra.web.id`, then add the TXT and A
records it shows at your domain registrar. SSL is issued automatically.

### Moving to another host

Any static host works (Netlify, Vercel, Cloudflare Pages, GitHub Pages): build command
`npm run build`, output directory `dist`. Then update the canonical URL and `og:url` in
`index.html`, `public/sitemap.xml`, `public/robots.txt`, the JSON-LD `url`, and EmailJS allowed
origins to the new domain.

---

## Updating content

Almost all content is plain HTML in **`index.html`**.

| To change… | Edit |
| --- | --- |
| Headline, intro, stats | `index.html` → `<section id="intro">` |
| About text | `<section id="about">` |
| Current job and recent roles | `<section id="now">` |
| Older roles | `<section id="journey">` (2019–2023) and `<section id="roots">` (2013–2019) |
| Projects | `<section id="projects">` |
| Skills | `<section id="skills">` |
| Education | `<section id="education">` |
| Contact links | `<section id="contact">` |
| CV download | Replace `public/cv/saputra-nady-cv.pdf` (keep the file name) |
| Search/LinkedIn preview text | `<head>`: `<title>`, `description`, `og:*` tags and the JSON-LD block |
| Copyright year | Footer in `index.html` |

**Adding a job:** copy an existing `<li>` inside a `.timeline` and edit the three lines
(`timeline__role`, `timeline__meta`, `timeline__desc`). The two long timelines show in two columns
on wide screens, so they handle 5–7 entries well. Past that, split into another section (below).

**Adding a whole new section (stop):** a section and a camera stop must stay in step:

1. Add a `<section class="stop">` in `index.html`, in tour order.
2. Add a matching entry in `src/stops.js`, **at the same position** in the list.
3. Add a dot for it in the `.tour-rail` nav (and, if wanted, a header nav link).

The camera stops are matched to sections by order, not by name.

**Moving the camera at a stop:** edit its entry in `src/stops.js`. Every field is explained at the
top of that file (`anchor`, `azimuth`, `elevation`, `distance`, `lift`, plus optional `shift`
and `stacked` overrides).

---

## How it works

- **Scroll → camera.** Each `<section class="stop">` has a camera stop in `src/stops.js`. As you
  scroll, the camera orbits between stops (an arc, not a straight line, so it doesn't pass through
  trees). Easing is time-based, so it moves at the same speed on 60 Hz and 120 Hz screens.
- **Two layouts.**
  - *Side layout* (landscape tablets and wider, `min-width: 768px and landscape` or `≥ 1024px`):
    panels sit beside the scene.
  - *Stacked layout* (phones and portrait tablets): each stop shows the scene first, then its panel
    scrolls past.

  The same media query lives in `src/style.css` and in `SIDE_LAYOUT` in `src/main.js`.
- **The model** (`public/models/forest-house/forest-house.glb`) is the Sketchfab model, compressed.
  It's unlit (baked colours), so the "moonlight" is a colour grade applied in `src/sky.js`.
- **Props** (desk, rack, whiteboard, car, tablet, books) are built in code (`src/props.js`,
  `src/workstation.js`) with lit materials and their own lights. Device screens are canvases
  redrawn about 12 times a second, and only when the camera is near.
- **Effects:** sky and moon (`sky.js`); wind, smoke, fireflies, birds and racoon (`ambience.js`);
  butterflies (`butterflies.js`); mist (`mist.js`); falling leaves (`leaves.js`); optional
  synthesised sounds (`sound.js`, off by default).
- **Fallbacks.**
  - No JavaScript: all text is visible over `public/scene-still.jpg`.
  - No WebGL, or the model fails or takes over 30 s: the same still view (`showStill()` in `main.js`).
  - Contact form fails: the visitor keeps their message and is shown your email address.
- **Contact form** (`src/contact.js`): a native `<dialog>` that posts to the EmailJS REST API. The
  page behind it doesn't scroll while it's open.
- **Motion policy:** the 3D scene always animates, even with the OS "Reduce motion" setting on
  (an owner decision). Page-level CSS motion (smooth scroll, panel slide-ins) still respects it.

---

## Things that are easy to break

- **Model node names.** Camera stops and effects find model parts by name (`Stairs`, `Chimney`,
  `Ground`, `Racoon`, `Stump002`, `GrassALPHA`, `TreeLeafs`…). If you re-run `optimize:model`, keep
  the flags `--flatten false --join false --palette false`, or those names disappear and the tour
  breaks. GLTFLoader also strips dots from names (`Windows.002` → `Windows002`).
- **Model scale.** The model is about 0.15 units across, so `main.js` scales it ×100. All
  positions in the props and stops assume that scale.
- **Prop positions** were chosen to avoid the power-line poles at roughly (−4.5, −5.1) and
  (−7.2, 2.5) and to keep camera sightlines clear. Moving a prop can put a pole or tree in front of
  another stop's camera. Check every stop after moving anything.
- **Stops ↔ sections** are matched by order (see *Adding a whole new section*).
- **Layout breakpoint** must match in CSS and JS (`SIDE_LAYOUT`).
- **Footer credit** for the model is required by its licence. Don't remove it.

---

## Maintenance checklist

Once a year (or before job hunting):

- [ ] Update roles, dates and "Present" in `index.html`; replace the CV PDF.
- [ ] Update the © year in the footer and the stats in the hero (years building, teams…).
- [ ] Send a test message through the contact form. EmailJS's Gmail connection **expires**
      silently (it had to be reconnected on 13 Dec 2026). Reconnect at EmailJS → Email Services.
- [ ] Check the domain renewal date at your `.web.id` registrar.
- [ ] Run `firebase login --reauth` if a deploy fails with "401 invalid credentials". The CLI's
      saved sign-in also expires.
- [ ] If headline or design changed, regenerate `og-image.jpg` (see below).

---

## Troubleshooting

| Symptom | Likely cause → fix |
| --- | --- |
| `npm run deploy` fails with **HTTP 401** / "invalid authentication credentials" | Saved Firebase sign-in expired → `firebase login --reauth`, then deploy again |
| Firebase CLI crashes on start (`SlowBuffer` / `prototype` errors) | Old CLI on newer Node → `npm install -g firebase-tools` |
| Contact form shows "couldn't be sent" | Check the browser console. EmailJS **412 "Gmail_API: Invalid grant"** = reconnect Gmail in EmailJS. **403** = add the domain to EmailJS allowed origins, or the monthly quota is used up |
| Site shows only a still image and no 3D | WebGL unavailable or the model failed to load. Check `/models/forest-house/forest-house.glb` returns 200 and look for errors in the console |
| A camera stop shows a tree or pole up close | A prop or stop angle changed. Adjust `azimuth`/`distance` in `src/stops.js` (or add a `stacked` override for phones only) |
| Build warning "chunks larger than 500 kB" | Expected: it's three.js. Harmless |
| `npm install` pulls newer packages and something looks different | Use `npm ci` to restore the exact tested versions |

---

## Regenerating images and the model

**`public/scene-still.jpg`** (fallback background, 1600 × 1000):
1. `npm run dev`, open http://localhost:5173/?capture. Capture mode hides all page UI and the
   chimney smoke, which looks like a second moon in a still.
2. Size the browser window to 1600 × 1000 (e.g. Chrome DevTools device toolbar), wait for the
   fly-in to finish, and take a screenshot.
3. Save as JPEG (quality about 80) to `public/scene-still.jpg`.

**`public/og-image.jpg`** (link preview, 1200 × 630):
1. Open http://localhost:5173/ at 1200 × 630 and wait for the hero text to appear.
2. In DevTools, hide `.hero__actions`, `.stats`, `.hero__hint`, the header actions, rail and zoom
   (set `display: none`) so only the headline and intro line remain.
3. Screenshot, save as JPEG to `public/og-image.jpg`. Keep the 1200 × 630 size; the `og:image`
   tags state it.

**Model** (`public/models/forest-house/forest-house.glb`): only if the source in
`assets-src/forest-house/` changes, run `npm run optimize:model` and keep its flags as they are.

---

## Updating dependencies

Everything is pinned, so the site keeps building as-is. To upgrade deliberately:

1. Upgrade one package at a time, starting with `vite`, then `three`.
2. **three.js** changes its API between releases. After upgrading, check the
   [three.js migration guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide) for every
   version you skipped. The parts most likely to be affected are `GLTFLoader` / `MeshoptDecoder`
   imports (`three/addons/...`), the shader injections in `ambience.js` (`onBeforeCompile`,
   `#include <project_vertex>`), and colour-space settings.
3. Run `npm run dev`, walk every stop on desktop and phone, open the contact form, then
   `npm run build`.

`npm audit` warnings coming from `@gltf-transform/cli` are dev-only. That tool is never shipped
to the browser.

---

## Project structure

```
index.html              Page content (all text, sections, contact dialog, meta tags)
firebase.json           Hosting config (serves dist/, cache headers)
.firebaserc             Firebase project link (personal-website-19016)
src/
  main.js               Renderer, camera tour, scroll mapping, layout, fallbacks, capture mode
  stops.js              Camera stops, one per section (in order)
  style.css             All styles; design tokens on :root
  sky.js                Night sky, stars, moon, clouds, moonlight colour grade
  ambience.js           Wind, chimney smoke, fireflies, birds, racoon
  butterflies.js        Procedural butterflies (fly, land, scatter)
  mist.js / leaves.js   Ground mist, falling leaves
  props.js              Places the code-built props; tablet and car
  workstation.js        Desk setup, home-lab rack, whiteboard, study books
  props-kit.js          Shared prop helpers (materials, screens, contact shadows)
  contact.js            Contact form (EmailJS REST)
  sound.js              Optional synthesised night sounds
public/                 Copied as-is into dist/
  models/forest-house/  Compressed model + its licence
  cv/                   Downloadable CV
  favicon*, apple-touch-icon.png, android-chrome-*.png, site.webmanifest
  og-image.jpg          Link preview image
  scene-still.jpg       Background when 3D can't run
  robots.txt, sitemap.xml
assets-src/forest-house/  Original uncompressed model from Sketchfab (not deployed)
claude/                 Development log and decisions
```

### Version control and releases

Git repository: https://github.com/nadysaptra/portfolio (branch `master`). This project continues
the history of the previous portfolio rather than starting a new repo.

| Tag | What it is |
| --- | --- |
| `v1.0.0` | The original React + Tailwind portfolio (2022–2026) |
| `v2.0.0` | This 3D Forest House site, first published 13 Dec 2026 |

- To look at or redeploy the old site: `git checkout v1.0.0` (it has its own README and build).
- Commit messages follow the repo's existing style: `feat:`, `fix:`, `asset:`, `docs:`.
- For a notable release, bump `version` in `package.json`, commit, then tag it:
  `git tag -a v2.1.0 -m "…" && git push origin master --tags`.
- `.gitignore` excludes `node_modules`, `dist`, the Firebase cache and local AI-tool folders
  (`.claude`, `.remember`, `.impeccable`).

---

## Credits and licences

### 3D model: "Forest House"

- **Author:** peachyroyalty — https://sketchfab.com/peachyroyalty
- **Source:** https://sketchfab.com/3d-models/forest-house-52429e4ef7bf4deda1309364a2cda86f
- **Licence:** [Creative Commons Attribution-NonCommercial 4.0 (CC BY-NC 4.0)](http://creativecommons.org/licenses/by-nc/4.0/)

Required credit (shown in the site footer and kept in `public/models/forest-house/license.txt`):

> This work is based on "Forest House"
> (https://sketchfab.com/3d-models/forest-house-52429e4ef7bf4deda1309364a2cda86f) by peachyroyalty
> (https://sketchfab.com/peachyroyalty) licensed under CC-BY-NC-4.0
> (http://creativecommons.org/licenses/by-nc/4.0/)

What this means for this project:

- The credit must stay visible wherever the site or the model is shared. Don't remove it from the footer.
- **Non-commercial only.** It's fine for a personal portfolio, but the model (and anything derived
  from it, including `og-image.jpg` and `scene-still.jpg`, which are renders of it) must not be used
  for paid client work, advertising or anything sold. For commercial use, ask the author for
  permission.
- The model was compressed (meshopt geometry, WebP textures) and recoloured at runtime. These are
  modifications under the licence's terms, and the same licence applies to them.

### Code-built props, effects and sounds

The desk setup, devices, home-lab rack, whiteboard, car, tablet, books, butterflies, falling leaves,
mist, sky, fireflies and night sounds are generated in code in this repository (`src/`). No
third-party 3D models, textures or audio files are used for them.

### Fonts

- **Young Serif** — © 2023 The Young Serif Project Authors, [SIL Open Font License 1.1](https://openfontlicense.org)
- **Manrope** — © 2019 The Manrope Project Authors, [SIL Open Font License 1.1](https://openfontlicense.org)

Self-hosted via [Fontsource](https://fontsource.org) (`@fontsource/young-serif`, `@fontsource/manrope`).

### Libraries and services

- [three.js](https://github.com/mrdoob/three.js) — MIT
- [Vite](https://github.com/vitejs/vite) — MIT
- [glTF Transform](https://github.com/donmccurdy/glTF-Transform) (dev tool for model compression) — MIT
- [EmailJS](https://www.emailjs.com) — third-party service used by the contact form (REST API, no SDK bundled)
- [Firebase Hosting](https://firebase.google.com/products/hosting) — hosting

### Personal content

The text, CV, logo and favicons (the "Nady SAPTRA" mark) are © 2026 Dwi Saputra Nady. All rights
reserved. Client and company names in the experience section belong to their respective owners
and are mentioned only to describe past and current work.

### Source code

© 2026 Dwi Saputra Nady. All rights reserved unless a licence file is added to this repository.
