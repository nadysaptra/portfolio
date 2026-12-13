# Feature — Forest House 3D Portfolio (dev spec)

Session: 2026-11-27

## Decisions
- **Concept:** scroll-driven camera tour around the "Forest House" glTF; each `<section class="stop">` = one camera stop.
- **Stack:** Vite 8 + Three.js 0.187 (vanilla JS, no framework). `npm run dev` → http://localhost:5173.
- **Content:** placeholders (name, projects, skills, contact) — to be replaced by the user.
- **Assets:** moved from project root to `public/models/forest-house/` (scene.gltf, scene.bin, textures/, license.txt).
- **License:** CC BY-NC 4.0 — credit footer (`.credit`) is mandatory and must stay; no commercial use.

## Scene rules
- Model is ~0.15 units in source → scaled ×100 (`MODEL_SCALE`).
- Framing radius is taken from the `Ground` node, not the whole model (power lines inflate the bbox).
- Materials are `KHR_materials_unlit`; lighting barely matters, fog colour = background `#2b3d33`.
- Front door faces −X (azimuth 270). The big redwood's foliage blocks the +Z/+X side → keep close-up stops on azimuth ~200–300.
- GLTFLoader strips dots from node names (`Windows.002` → `Windows002`).
- Stops live in `src/stops.js` (anchor, azimuth, elevation, distance, lift). Count must match sections in `index.html`.
- Portrait screens pull the camera back by `1/aspect` (clamped 1–1.8).

## CSS
- Tokens on `:root` (`--color-*`, `--font-*`, `--space-1..5`, `--gutter` 16px mobile / 48px ≥768px).
- BEM-ish class naming (`site-header__nav`, `projects__meta`), state classes `is-visible`, `is-active`, `is-done`.
- Fonts: Young Serif (display, weight 400) + Manrope (body) via Google Fonts — Fraunces dropped as overused.
- Hero has no eyebrow label; role sits in the lede. Tag chips padded 8px/16px minimum.
- Hero copy uses its own `.hero` class (no box, text-shadow), not a `.panel` modifier; `.panel` and `.hero` share only the reveal transition.

## Ambience (`src/ambience.js`)
- Wind: world-space vertex sway injected via `onBeforeCompile` into `project_vertex` for `GrassALPHA` (flat 0.035) and `TreeLeafs` (0.018 per unit above ground).
- Chimney smoke: 16 canvas-texture sprites looping from the `Chimney` node top; `renderOrder = 1` so they draw after the (depthWrite:false) foliage they rise through.
- Fireflies: 40 additive `Points` with a custom shader (drift + blink), scattered over half the ground radius.
- Window glow was tried and dropped — the `Windows` mesh spans several windows, so glows landed beside the panes.

## Model compression
- Source assets live in `assets-src/forest-house/` (not served). Shipped file: `public/models/forest-house/forest-house.glb`.
- Rebuild with `npm run optimize:model` (gltf-transform 4.5: meshopt geometry + WebP textures). 10.2 MB → 885 KB.
- Must keep `--flatten false --join false --palette false`: camera stops look up nodes by name (`Stairs`, `Windows`, `Chimney`, `Ground`) and wind looks up materials by name (`GrassALPHA`, `TreeLeafs`).
- Loader uses `MeshoptDecoder` from `three/addons/libs/meshopt_decoder.module.js`; WebP is decoded natively by GLTFLoader.
- Loading bar tracks bytes of the GLB (single request) instead of item count.

## Resume content (2026-11-27)
- Content from `~/Documents/NADY RESUME.pdf`. Public page shows city (Magelang, Central Java), email, website, handle only — **street address and phone deliberately omitted**.
- Spelling normalised from the PDF: "Achamd" → "Achmad", "Des" → "Dec", "perfomance" → "performance". Current roles still say "Present" as on the resume.
- 9 sections ↔ 9 stops: intro, about (stairs), now (windows), journey 2019–22 (racoon), roots 2013–19 (felled redwood), projects (fence), skills (chimney), education (looking up at moon), contact (wide).
- Sections can be taller than the viewport, so tour progress is section-centre based (`scrollProgress`), and the nav/reveal observer uses a centre-line `rootMargin` instead of a ratio threshold. `data-nav` maps journey/roots to the Experience link.
- New list patterns: `.timeline` (role / meta / desc), `.projects` grid rows, `.skills` dl.

## Night scene (`src/sky.js`, `src/butterflies.js`)
- Gradient dome + 500 twinkling stars + occasional shooting star, all in a camera-following group.
- Moon sits up-right of the view and climbs with tour progress; it eases after camera turns (lerp 0.025) so it feels distant.
- Clouds drift across the moon; their cover dims the moon/halo and the moonlight grade.
- "Moonlight" = colour grade on the unlit model materials: dusk tint at stop 0 → cool night tint at the last stop.
- Fireflies: 70, flash-and-fade rhythm, more awake as `tour` → 1. Birds: idle head turns and hops.
- Butterflies: 8 procedural (canvas-drawn wings, 3 palettes), bursts of flapping + glides, homes biased to the front (−X) of the clearing.

## Phone layout (< 768px)
- Each `.stop` (except intro) gets 65svh of open scene above its panel and 35svh below, so stops are seen before the panel scrolls over them. Desktop keeps one 100svh screen per stop.
- `stopAnchor()` in main.js: on phones a stop is reached when its panel's top enters the bottom quarter of the screen; on desktop, at the section centre. `PHONE_MAX = 768` must match the CSS breakpoint.
- Credit footer is in normal flow at the end of the page on phones (fixed bottom-right only ≥ 768px), so it never overlaps a panel.

## Motion policy (changed 2026-11-27, owner's decision)
- The 3D scene **always animates**, ignoring `prefers-reduced-motion` (camera easing, pointer parallax, butterflies, birds, fireflies, smoke, wind, clouds, shooting stars). The owner's Mac has Reduce motion on and wanted the scene moving.
- CSS still honours the setting for page-level motion only: smooth anchor scrolling and the panel slide-in.
- Effects receive `update(seconds, tour)` with real elapsed seconds.

## Content update from LinkedIn export (`~/Documents/NADY RESUME - 2026.pdf`)
- The 2026 LinkedIn export is the source of truth where it differs from the 2022 resume (roles, dates, location, website, degree).
- Current role: **360&5** (Shopify Plus agency), Frontend Engineer, Feb 2024 – Present. Company name is always written exactly "360&5" (`360&amp;5` in HTML).
- Location → Yogyakarta, Indonesia. Website → nadysaptra.web.id (owner update; was .xyz then .me). Canonical URL set to https://nadysaptra.web.id/. LinkedIn link added to contact.
- Added Vemobo (2021–23); Datacakra and TriSquare now ended roles; dates corrected for Bountie, Gamatechno, Jetcompany.co (GetAjaib), Jelajah Magelang.
- Kept from the 2022 resume (not on LinkedIn): Website Desa, crop-yield portal, Dennyja World, Gamatechno/Tarumanagara detail, sistemhotel.com, senior high school.
- Jelajah Magelang links to its Play Store listing (from the LinkedIn export).

## Animation pass 2 (2026-11-27)
- **Camera = orbit rig** (target + azimuth/elevation/distance) instead of position lerp. Between stops it interpolates the angles (shortest way round) and arcs: +35% distance and +10° elevation at mid-move. Verified no solid mesh in front of the camera at any mid-move.
- **Frame-rate independent easing:** `1 - exp(-4·dt)` (CAMERA_DAMPING = 4); all effects get `update(seconds, tour, dt)`, seconds measured from scene start.
- **Intro fly-in:** 3.6 s from 68° elevation, 2.6× distance, swung 70°; moon/stars fade in; hero copy waits via `--hero-delay` (2.4 s, cleared after first load).
- **Mist** (`src/mist.js`): 3 horizontal noise layers at 0.25/0.7/1.3 above ground, edge-faded, thicker as the tour goes on.
- **Leaves** (`src/leaves.js`): instanced, spawn from the upper half of the birch trees (BTree*), sway + tumble, 36 (18 on low power).
- **Butterflies:** fly → land → rest → leave state machine; 14 perch points raycast onto fences, stumps and the felled redwood; scatter from the pointer ray (0.9 units).
- **Fireflies** drift to the point on the pointer ray nearest the clearing centre while the pointer is active (idle after 2.5 s).
- **Birds** fly off when the camera is within 5.5 units, return beyond 8.5 (tuned from measured stop distances). **Racoon** breathes along its world-up axis and looks around. Pivots verified within 0.4 units of each mesh centre.
- **Panels:** timeline/project/skill entries stagger in 80 ms apart.
- **Low power** (`max-width: 767px` or `pointer: coarse`): DPR ≤ 1.5, no MSAA, 40 fireflies, 300 stars, 5 butterflies, 18 leaves.
- **Night sounds** (`src/sound.js`): Web Audio synthesis only (wind noise, 2 crickets, owl every 14–30 s); off by default; header button with `aria-pressed`; crickets louder as the tour deepens.

## Professional pass (2026-11-27)
- **Props in code** (`src/props.js`, no downloaded assets): outdoor desk with laptop (types a Liquid section, "360&5" comment), monitor (storefront wireframe), phone (Jelajah Magelang map), lantern + mug + stool; tablet on Stump003 (Wonosobo crop-yield dashboard); low-poly hatchback with headlights. Lit `MeshStandardMaterial` + flat shading, with their own moonlight (Directional 0.9, Ambient 0.35, Hemisphere 0.6) — the house model stays unlit. Screens are canvas textures redrawn ~12×/s.
- Placement verified against power-line poles at (−4.5, −5.1) and (−7.2, 2.5): desk (−6.6, 1.0), car (−7.3, −4.7) scaled 0.78. Butterflies no longer perch on Stump003.
- **Stops retargeted:** Now → Workstation (close-up), 2019–23 → Car, 2013–19 → Racoon, Projects → Tablet. Anchors resolve via `scene.getObjectByName`, so props can be targets.
- **Zoom:** +/−/1× buttons and Ctrl/⌘ + wheel (trackpad pinch), 0.4×–1.6× of the stop distance, damped. Tablet/desktop only (≥ 768px) — on phones the buttons collide with the copy.
- **Credibility:** hero = headline "Fast, polished storefronts and apps, built with care." then a value line that names Nady and 360&5 (no small uppercase label above the h1), CTAs (Download CV → `public/cv/saputra-nady-cv.pdf` from the 2026 LinkedIn export; LinkedIn; Email), stats 13+ years / 14 teams / 4 countries / ~220 village sites (all derived from the CVs). Motto moved into About as a pull quote. No "available for work" badge — status unknown.
- **Polish:** header "Download CV" + compact Sound toggle, desktop tour rail (≥ 1024px, active dot follows nearest stop, hover labels), vignette overlay, skip link, real footer (© line + CC BY-NC credit) replaces the fixed credit, hero scroll hint, `.button` / `.button--ghost` / `.button--small` components.

## UI review fixes (2026-11-27)
- Website → https://nadysaptra.web.id (contact link + `<link rel="canonical">` + `og:url`).
- Hero scrim: `.stop--intro::before` — left + bottom gradient on ≥ 768px, bottom gradient on phones.
- Phones: intro has 58svh top padding so the first screen is the island; header "Download CV" hidden (hero has it).
- Header gets a blurred backing (`.is-scrolled`) once the page scrolls > 24px.
- ≥ 1024px: `.stop--right` padding-right 96px to clear the tour rail; zoom buttons sit at right 12px under the rail.
- Particles near the lens: leaves shrink to nothing within 1.4–3.2 units of the camera; butterflies steer away inside 2.4 units (and leave perches).
- Screens tinted 0xc8c8c8 so they glow without blowing out; tablet chart oscillates 55–100% instead of replaying from empty. Projects stop azimuth 252, distance 0.24 so the tablet sits clear of the left panel.
- Fonts self-hosted via @fontsource (latin subsets imported at the top of style.css); Google Fonts removed.
- Loader: moon disc with a breathing scale/opacity pulse (no glow shadow — design-hook rule), "Nady" wordmark, small label, progress bar.
- Favicon `public/favicon.svg` (moon + cabin); social card `public/og-image.jpg` 1200×630 captured from the hero; OG + Twitter meta; theme-color #1c2a24.
- Note: `npm audit` moderates come only from the dev-only @gltf-transform/cli; nothing ships to the browser.

## Developer's corner (2026-11-27)
- Module split: `src/props-kit.js` (PALETTE, lit, box, screen, screenMaterial, glowTexture) · `src/workstation.js` (desk setup, home lab, whiteboard, LED strip) · `src/props.js` (placement, tablet, car).
- **Desk** (1.9 × 0.78, A-frame trestles, top at 0.75): laptop on an aluminium stand (Liquid typing), main monitor (storefront), angled second monitor (terminal: theme check → build → `shopify theme push --store example`), webcam with on-LED, sticky notes, mechanical keyboard (70 instanced keycaps, accent keys), mouse + pad, USB-C hub with SSD + flash drive, Raspberry Pi, cables (TubeGeometry), iPhone (Jelajah Magelang) + Android on a stand (nJelajahi Wonosobo: Dieng, Telaga Warna, Sikunir, Kalianget), notebook + pen, mug with steam sprites, headphones on the side, articulated desk lamp (warm SpotLight; replaces the lantern), ergonomic chair swivelled out so it doesn't hide the desk.
- **Home lab** to the desk's left (desk frame offset −1.45, −0.2): open rack with UPS (display), NAS (4 bays), two 1U servers, 12-port switch, router with antennas. All status lights share one InstancedMesh (`ledStrip`) with network-style flicker.
- **Whiteboard** on an easel at (−6.4, −2.0) facing −X: hand-drawn storefront architecture + sticky notes + markers, own SpotLight. Skills stop now targets it (chimney view retired).
- Printer/scanner deliberately left out to keep the scene readable.
- New stop option `shift` (screen-right offset × radius) — applied only ≥ 1024px, where panels sit beside the scene. Used on Workstation (0.05) and Whiteboard (0.08).

## Review round 3 (2026-11-27)
- **Layout rule:** side-by-side panels only for `(min-width: 768px) and (orientation: landscape), (min-width: 1024px)` — `SIDE_LAYOUT` in main.js, same query in style.css. Phones *and portrait tablets* use the stacked layout (scene first, panel scrolls past).
- **Stop option `stacked`:** per-stop overrides for the stacked layout. Car uses azimuth 120 / distance 0.55 there (50° put the camera in the redwood foliage once portrait pull-back applied — found by raycast sweep).
- Whiteboard moved to (−6.5, −2.8) so it's out of the About camera's line to the stairs.
- **Contact shadows** (`contactShadow` in props-kit.js): radial-blur decals under the car, desk, chair, rack and whiteboard.
- **Education stop** now targets `Studies` on Stump002: four textbooks, mortarboard with tassel, rolled diploma. Moon look-up retired (moon still frames Contact and the car). Butterflies no longer perch on Stump002.
- Contact links are 44px pill buttons; panel meta and stat labels bumped to 14px / 13px; header nav gains "Education".
- Device screens stop redrawing when the camera is > 14 units away (`SCREEN_READ_DISTANCE`); LEDs keep blinking.

## Review round 4 (2026-11-27)
- **Progressive enhancement:** inline `<script>` in `<head>` adds `.js`; every reveal-hidden state (`opacity: 0`) is scoped under `.js`, and the loader only displays with `.js`. Without JS, all content is visible over `public/scene-still.jpg`.
- **3D fallback:** `showStill()` in main.js removes `.js` (→ still image, visible content, scene controls hidden) when WebGL can't be created, the model errors, `init` throws, or the model takes > 30 s. A late-arriving model is ignored after falling back. Verified by temporarily renaming the GLB.
- `scene-still.jpg` (1600×1000) captured from the live intro with UI and smoke hidden (smoke read as a second moon in a still).
- **Two-column timelines:** `.panel--wide` (journey, roots) → 700px, 2-column `.timeline` at ≥ 1200px. At 1280×720 panels are 557 / 490px tall (were 718).
- Camera: car stop now 120° everywhere (clear of foliage, pole and whiteboard), distance 0.85, shift −0.16 (stacked: 0.55, no shift). Racoon shift 0.22; tablet shift −0.05.
- Tour rail + zoom controls moved after `<main>` in the DOM so keyboard users reach the hero CTAs first.
- JSON-LD `Person` (name, job title, worksFor 360&5, Yogyakarta, email, url, LinkedIn sameAs, knowsAbout).
- 360&5 entry: "Frontend engineer across several Shopify Plus storefronts, including Moneymax, HushHome, Playful Promises and Pivene." (from the owner).

## Experience copy rewrite (2026-11-27)
- Every role description rewritten as one or two full sentences: what was built, for whom, and with what — drawn only from the 2022 resume + 2026 LinkedIn export (no invented metrics or outcomes). Current role in present participle ("Building and looking after…"), past roles in past tense, no "I".
- Short laptop screens (≥ 1200px wide, ≤ 860px tall): `.panel--wide` compacts (780px, 13px descriptions, tighter spacing) and side-layout stops pad 88px top / 16px bottom so panels centre below the fixed header. At 1280×720 the two long panels sit at 88–704px and 119–672px.

## Contact form (2026-12-13)
- Ported from the old site (personal-website-19016.web.app): same EmailJS account — service `service_t0787bd`, template `template_upnx4ys`, public key `MaJHkvJ-2foJBvy11` — and the same template fields `from_name`, `reply_to`, `message`. Sent via EmailJS REST (`api.emailjs.com/api/v1.0/email/send`), no SDK dependency. Code: `src/contact.js`, wired first in main.js so it works even if the 3D scene fails.
- UI: native `<dialog>` (focus trap, Esc, focus returns to opener). Openers are `[data-open-contact]` mailto links (no-JS fallback): a form-icon button in the header (icon-only < 768px, "Contact form" label above) and "Write me a message" in the Contact panel. Icons live in an inline SVG sprite (`#icon-form`, `#icon-close`, `#icon-check`).
- States on `data-state`: idle → sending (spinner, disabled) → sent (confirmation, form hidden) or back to idle with an inline error + mailto fallback; values are kept on failure.
- Validation on blur/submit with specific messages; message min 10 (trimmed) / max 2000 with counter. Honeypot field `company` silently "succeeds" without sending. Inputs 16px (no iOS zoom), 48px tall; phone = bottom sheet.
- Live test 2026-12-13: first attempt returned 412 "Gmail_API: Invalid grant" (EmailJS Gmail connection had expired, so the old site was broken too); owner reconnected Gmail and the resend returned 200 OK. Still to do: add nadysaptra.web.id to EmailJS allowed origins if that restriction is on.
- **Scroll lock:** opening the dialog adds `html.is-dialog-open` (overflow hidden + `scrollbar-gutter: stable`), removed on the dialog's `close` event; the dialog has `overscroll-behavior: contain`. Verified: 20 wheel ticks while open left scrollY unchanged; scrolling resumes after close.
- **Header fit:** with the form button added, the full header needs ~870px, so the text menu shows only ≥ 1100px (logo + Sound + Contact form + Download CV below that). Sound toggle is `white-space: nowrap`. Verified no overflow at 375 / 602 / 820 / 1100 / 1180 / 1280px.

## Publishing setup (2026-12-13)
- Hosting: Firebase project `personal-website-19016` (from ~/WORK/App/portfolio `.firebaserc`). `firebase.json` serves `dist/`, cleanUrls, long cache for hashed `/assets/**`, 7-day cache for models/images.
- Scripts: `npm run deploy` (build + `firebase deploy --only hosting`), `npm run deploy:preview` (7-day preview channel). Deploying replaces the old React site on that project; rollback via Hosting release history.
- Firebase CLI updated 2026-12-13: 15.39.0 installed globally under Node 26 (`~/.local/bin/firebase`, ahead of the old 12.8.1 in nvm v16 on PATH). Already signed in; `firebase use` resolves `personal-website-19016`. npm skipped two optional install scripts (protobufjs, re2) under its allow-scripts policy; not needed for hosting deploys.
- Copied from the old portfolio: favicon.ico, favicon-16/32, apple-touch-icon, android-chrome 192/512. My earlier `favicon.svg` removed; head now links the .ico/.png set + `site.webmanifest` (rewritten with real name and #1c2a24 colours).
- Added `robots.txt` (with sitemap) and `sitemap.xml` for https://nadysaptra.web.id/.
- README.md: setup, scripts, publish steps, custom domain, post-deploy checks, credits (CC BY-NC 4.0 model incl. derived renders, OFL fonts, MIT libs, EmailJS, personal content).

## First live deploy (2026-12-13)
- First attempt failed with HTTP 401 (stored CLI token expired); owner ran `firebase login --reauth`, then `npm run deploy` released 25 files to `personal-website-19016`.
- Live and verified: https://personal-website-19016.web.app and https://nadysaptra.web.id (custom domain was already connected, A record 199.36.158.100). Page, GLB, favicon, OG image, CV and sitemap return 200; scene renders with no console errors.
- Still to check by the owner: one contact-form message from the live domain (EmailJS allowed origins).

## Long-term documentation (2026-12-13)
- README rewritten for a return visit years later: quick start (`npm ci`), exact versions table, accounts & services (Firebase project, domain, EmailJS IDs + template field names, Gmail, Sketchfab), publishing + rollback, content-editing map (section ids), how it works, things that are easy to break, yearly maintenance checklist, troubleshooting table (401 deploy, CLI crash, EmailJS 412/403, still-only view), image/model regeneration, dependency-upgrade procedure, structure, version-control note, credits.
- Dependencies pinned exactly in package.json (no ^), `engines.node >= 20`; lockfile synced.
- New `?capture` URL mode (main.js `CAPTURE`): hides page UI and skips chimney smoke, for re-shooting `scene-still.jpg` / `og-image.jpg`. Not yet deployed (local-only use).

## Git (2026-12-13)
- This folder now continues https://github.com/nadysaptra/portfolio (branch `master`): old tip f79b5c5 tagged `v1.0.0` (React site); new site committed on top as `feat!: rebuild portfolio as a 3D Forest House tour (v2)`, tagged `v2.0.0`; package.json version 2.0.0. History preserved, push is a fast-forward.
- .gitignore: node_modules, dist, .firebase, .DS_Store, .claude, .remember, .impeccable, .playwright-mcp. The old repo's committed .firebase cache files were dropped.
- Pushed 2026-12-13: `master` f79b5c5..b66a087 (fast-forward) plus tags `v1.0.0`, `v2.0.0`. GitHub's Dependabot notice on push: shipped dependencies have 0 advisories (`npm audit --omit=dev`); remaining moderates are in the dev-only @gltf-transform/cli tree (glob/minimatch). Old v1 React lockfile alerts should close as Dependabot rescans master.
- Follow-up: `npm audit fix` (non-breaking) bumped cross-spawn 7.0.6 → 7.1.2 in the dev tool tree, clearing the critical (Windows-only) advisory. 4 moderates remain in @gltf-transform/cli → glob/minimatch; fixing them needs a major downgrade of the tool, so left as-is (dev-only, never shipped).
