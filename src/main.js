import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { STOPS } from './stops.js';
import { addAmbience } from './ambience.js';
import { addSky } from './sky.js';
import { addButterflies } from './butterflies.js';
import { addMist } from './mist.js';
import { addLeaves } from './leaves.js';
import { addProps } from './props.js';
import { createNightSounds } from './sound.js';
import { initContactForm } from './contact.js';

// Built from assets-src/forest-house/scene.gltf with `npm run optimize:model` (meshopt + WebP).
const MODEL_URL = '/models/forest-house/forest-house.glb';
const MODEL_SCALE = 100;
const FRAME_NODE = 'Ground';
const FOG_COLOR = 0x2b3d33;
const PHONE_MAX = 768; // phones: fewer particles (see lowPower)
// `?capture` in the URL hides the page UI and chimney smoke, for re-shooting og-image.jpg and
// scene-still.jpg (see README → Regenerating images).
const CAPTURE = new URLSearchParams(window.location.search).has('capture');
if (CAPTURE) document.documentElement.classList.add('capture');
// Panels sit beside the scene on landscape tablets and up; phones and portrait tablets stack them
// under the scene (keep in sync with the matching media query in style.css).
const SIDE_LAYOUT = window.matchMedia('(min-width: 768px) and (orientation: landscape), (min-width: 1024px)');
const SIDE_PANELS_MIN = 1024; // from here up, panels sit beside the scene with room to spare

// Camera feel.
const CAMERA_DAMPING = 4; // higher = snappier; frame-rate independent (see `damp` below)
const TRANSITION_PULL_OUT = 0.35; // extra distance mid-move, as a share of the stop distance
const TRANSITION_RISE = THREE.MathUtils.degToRad(10); // extra elevation mid-move
const INTRO_SECONDS = 3.6;
const ZOOM_MIN = 0.4; // closest: 40% of the stop's distance
const ZOOM_MAX = 1.6;
const ZOOM_STEP = 1.25;

// Phones and touch devices get fewer particles and a lower render resolution.
const lowPower = window.matchMedia(`(max-width: ${PHONE_MAX - 1}px), (pointer: coarse)`).matches;

const canvas = document.querySelector('.scene');
const loader = document.querySelector('.loader');
const loaderFill = document.querySelector('.loader__fill');
const sections = [...document.querySelectorAll('.stop')];
const navLinks = [...document.querySelectorAll('.site-header__nav a')];
const soundToggle = document.querySelector('.sound-toggle');
const zoomButtons = document.querySelectorAll('[data-zoom]');
const railLinks = [...document.querySelectorAll('.tour-rail a')];

// The contact form doesn't depend on the 3D scene, so it's wired up first.
initContactForm();

const MODEL_TIMEOUT_MS = 30000;

/**
 * Fall back to the no-scene page (a still image behind fully visible content) when WebGL is
 * unavailable or the model can't load, instead of leaving the loader over everything.
 */
let stillMode = false;
function showStill(reason) {
  stillMode = true;
  console.warn('3D scene unavailable, showing the still version:', reason);
  document.documentElement.classList.remove('js');
  renderer?.setAnimationLoop(null);
}

let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowPower });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowPower ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
} catch (err) {
  showStill(err);
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(FOG_COLOR);

const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 500);

// The model ships with KHR_materials_unlit, so lights only affect the props (props.js).
scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x22331f, 0.6));

/**
 * The camera is an orbit rig: a look target plus azimuth / elevation / distance around it.
 * Moving between stops interpolates those values, so the camera swings around the clearing
 * instead of cutting straight through trees and the house.
 */
const makeRig = () => ({ target: new THREE.Vector3(), az: 0, el: 0, dist: 1 });
let rigs = [];
let resolveRigs = () => {};
const desired = makeRig();
const current = makeRig();
const intro = makeRig();
const view = makeRig();

let effects = [];
let tour = 0;
let zoom = 1;
let smoothZoom = 1;
let startMs = null;
let lastMs = null;

// Pointer: screen position for parallax, plus a world ray that effects can react to.
const pointer = new THREE.Vector2();
const smoothPointer = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const pointerState = { ray: raycaster.ray, active: false };
let pointerIdleTimer = 0;

const sounds = createNightSounds();

/** Exponential smoothing that behaves the same at 60 Hz and 120 Hz. */
const damp = (dt) => 1 - Math.exp(-CAMERA_DAMPING * dt);

/** Shortest signed difference between two angles. */
function angleDelta(from, to) {
  return THREE.MathUtils.euclideanModulo(to - from + Math.PI, Math.PI * 2) - Math.PI;
}

/** Turn a stop definition into an orbit rig. Anchors can be model nodes or props (props.js). */
function resolveRig(baseStop, center, radius) {
  // Stops can override their angle for the stacked (portrait) layout, where the camera pulls back.
  const stop = !SIDE_LAYOUT.matches && baseStop.stacked ? { ...baseStop, ...baseStop.stacked } : baseStop;
  const rig = makeRig();
  const anchor = stop.anchor && scene.getObjectByName(stop.anchor);
  if (anchor) {
    new THREE.Box3().setFromObject(anchor).getCenter(rig.target);
  } else {
    rig.target.copy(center);
  }
  rig.target.y += stop.lift * radius;
  rig.az = THREE.MathUtils.degToRad(stop.azimuth);
  // Optional sideways shift (screen-right), so a subject can sit beside a panel instead of under it.
  // Only when panels sit beside the scene; on narrower screens they're below it.
  if (stop.shift && window.innerWidth >= SIDE_PANELS_MIN) {
    rig.target.x += Math.cos(rig.az) * stop.shift * radius;
    rig.target.z -= Math.sin(rig.az) * stop.shift * radius;
  }
  rig.el = THREE.MathUtils.degToRad(stop.elevation);
  // Portrait screens have a narrower horizontal FOV, so pull back to keep the subject in frame.
  const fit = Math.min(Math.max(1 / camera.aspect, 1), 1.8);
  rig.dist = stop.distance * radius * fit;
  return rig;
}

function placeCamera(rig) {
  camera.position
    .set(Math.cos(rig.el) * Math.sin(rig.az), Math.sin(rig.el), Math.cos(rig.el) * Math.cos(rig.az))
    .multiplyScalar(rig.dist)
    .add(rig.target);
  camera.lookAt(rig.target);
}

/**
 * Scroll position (viewport middle, in page px) at which a section's camera stop is reached.
 * Side layout: the section's centre. Stacked layout (phones, portrait tablets): just as its panel
 * enters the bottom quarter of the screen, so the stop is seen in full before the panel scrolls
 * over it (see `.stop` in style.css).
 */
function stopAnchor(section) {
  const vh = window.innerHeight;
  const panel = section.querySelector('.panel');
  if (panel && !SIDE_LAYOUT.matches) {
    return panel.getBoundingClientRect().top + window.scrollY - vh * 0.25;
  }
  return section.offsetTop + section.offsetHeight / 2;
}

/** Tour position in stops (0 … stops − 1), interpolated between section anchors. */
function scrollProgress() {
  const mid = window.scrollY + window.innerHeight / 2;
  const anchors = sections.map(stopAnchor);
  if (mid <= anchors[0]) return 0;
  for (let i = 0; i < anchors.length - 1; i++) {
    if (mid < anchors[i + 1]) return i + (mid - anchors[i]) / (anchors[i + 1] - anchors[i]);
  }
  return anchors.length - 1;
}

function updateDesired() {
  if (!rigs.length) return;
  const p = Math.min(scrollProgress(), rigs.length - 1);
  tour = p / (rigs.length - 1);
  const nearest = Math.round(p);
  railLinks.forEach((a, i) => a.classList.toggle('is-active', i === nearest));
  const i = Math.min(Math.floor(p), rigs.length - 2);
  const t = THREE.MathUtils.smootherstep(p - i, 0, 1);
  const a = rigs[i];
  const b = rigs[i + 1];
  // Arc between stops: pull out and rise a little mid-move, settle in at each stop.
  const arc = Math.sin(Math.PI * t);
  desired.target.lerpVectors(a.target, b.target, t);
  desired.az = a.az + angleDelta(a.az, b.az) * t;
  desired.el = THREE.MathUtils.lerp(a.el, b.el, t) + TRANSITION_RISE * arc;
  desired.dist = THREE.MathUtils.lerp(a.dist, b.dist, t) * (1 + TRANSITION_PULL_OUT * arc);
}

function init(gltf) {
  const model = gltf.scene;
  // The Sketchfab export is ~0.15 units across; scale it into a comfortable range for the camera.
  model.scale.setScalar(MODEL_SCALE);
  scene.add(model);
  model.updateMatrixWorld(true);

  // Frame against the ground patch — the power lines stretch the full bounding box.
  const box = new THREE.Box3().setFromObject(model.getObjectByName(FRAME_NODE) ?? model);
  const center = box.getCenter(new THREE.Vector3());
  const radius = box.getSize(new THREE.Vector3()).length() / 2;
  const groundY = box.min.y;

  scene.fog = new THREE.Fog(FOG_COLOR, radius * 2, radius * 6);
  // Props first: some camera stops look at them.
  const props = addProps({ scene, model, camera });
  scene.updateMatrixWorld(true);
  resolveRigs = () => {
    rigs = STOPS.map((stop) => resolveRig(stop, center, radius));
  };
  resolveRigs();

  const context = {
    scene,
    camera,
    model,
    center,
    radius,
    groundY,
    lowPower,
    pointer: pointerState,
    stopCount: STOPS.length,
    capture: CAPTURE,
  };
  effects = [
    props,
    addSky(context),
    addMist(context),
    addAmbience(context),
    addButterflies(context),
    addLeaves(context),
  ];

  updateDesired();
  Object.assign(current, { az: desired.az, el: desired.el, dist: desired.dist });
  current.target.copy(desired.target);

  // Intro: start high above the treetops, swung round to one side, and swoop down to the first stop.
  intro.target.copy(center);
  intro.az = desired.az - THREE.MathUtils.degToRad(70);
  intro.el = THREE.MathUtils.degToRad(68);
  intro.dist = desired.dist * 2.6;

  loader.classList.add('is-done');
  renderer.setAnimationLoop(render);
  // Hold the hero copy until the camera has mostly landed, only on first load.
  setTimeout(() => document.body.style.removeProperty('--hero-delay'), INTRO_SECONDS * 1000 + 600);
}

function render(ms) {
  startMs ??= ms;
  const dt = Math.min((ms - (lastMs ?? ms)) / 1000, 0.1);
  lastMs = ms;
  const seconds = (ms - startMs) / 1000;

  // Ease the rig toward the scroll-driven stop.
  const k = damp(dt);
  current.target.lerp(desired.target, k);
  current.az += angleDelta(current.az, desired.az) * k;
  current.el += (desired.el - current.el) * k;
  current.dist += (desired.dist - current.dist) * k;

  // Visitor zoom scales the distance to whatever the camera is looking at.
  smoothZoom += (zoom - smoothZoom) * k;

  // Blend in from the intro pose during the first few seconds.
  const u = THREE.MathUtils.smootherstep(seconds / INTRO_SECONDS, 0, 1);
  view.target.lerpVectors(intro.target, current.target, u);
  view.az = intro.az + angleDelta(intro.az, current.az) * u;
  view.el = THREE.MathUtils.lerp(intro.el, current.el, u);
  view.dist = THREE.MathUtils.lerp(intro.dist, current.dist * smoothZoom, u);
  placeCamera(view);

  // Gentle parallax from the pointer, in the camera's own right/up directions.
  smoothPointer.lerp(pointer, 1 - Math.exp(-3 * dt));
  const parallax = view.dist * 0.012;
  camera.position
    .addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), smoothPointer.x * parallax)
    .addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), smoothPointer.y * parallax * 0.6);
  camera.lookAt(view.target);
  camera.updateMatrixWorld();

  raycaster.setFromCamera(pointer, camera);
  if (pointerState.active && ms - pointerIdleTimer > 2500) pointerState.active = false;

  for (const effect of effects) effect.update(seconds, tour, dt);
  sounds.update(tour);

  renderer.render(scene, camera);
}

// Loading
// The GLB is a single file, so track its bytes.
function onModelProgress(e) {
  if (e.lengthComputable) loaderFill.style.transform = `scaleX(${e.loaded / e.total})`;
}
if (renderer) {
  const timeout = setTimeout(() => showStill('model took too long to load'), MODEL_TIMEOUT_MS);
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(
    MODEL_URL,
    (gltf) => {
      clearTimeout(timeout);
      if (stillMode) return; // gave up waiting; stay on the still version
      try {
        init(gltf);
      } catch (err) {
        showStill(err);
      }
    },
    onModelProgress,
    (err) => {
      clearTimeout(timeout);
      showStill(err);
    }
  );
}

// Events
const header = document.querySelector('.site-header');
window.addEventListener(
  'scroll',
  () => {
    updateDesired();
    // Give the header a backing once content can scroll underneath it.
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  },
  { passive: true }
);
header.classList.toggle('is-scrolled', window.scrollY > 24);

window.addEventListener('resize', () => {
  if (!renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  resolveRigs();
  updateDesired();
});

window.addEventListener('pointermove', (e) => {
  pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  pointerState.active = true;
  pointerIdleTimer = performance.now();
});

document.addEventListener('pointerleave', () => {
  pointerState.active = false;
});

// Zoom: +/− buttons, and Ctrl/⌘ + wheel (which is also how trackpad pinch arrives).
function setZoom(value) {
  zoom = THREE.MathUtils.clamp(value, ZOOM_MIN, ZOOM_MAX);
  zoomButtons.forEach((button) => {
    const dir = button.dataset.zoom;
    button.disabled =
      (dir === 'in' && zoom <= ZOOM_MIN + 1e-3) ||
      (dir === 'out' && zoom >= ZOOM_MAX - 1e-3) ||
      (dir === 'reset' && Math.abs(zoom - 1) < 1e-3);
  });
}
zoomButtons.forEach((button) =>
  button.addEventListener('click', () => {
    const dir = button.dataset.zoom;
    setZoom(dir === 'reset' ? 1 : dir === 'in' ? zoom / ZOOM_STEP : zoom * ZOOM_STEP);
  })
);
window.addEventListener(
  'wheel',
  (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    setZoom(zoom * Math.exp(e.deltaY * 0.01));
  },
  { passive: false }
);
setZoom(1);

soundToggle.addEventListener('click', () => {
  const on = sounds.toggle();
  soundToggle.setAttribute('aria-pressed', String(on));
  soundToggle.querySelector('.sound-toggle__state').textContent = on ? 'on' : 'off';
});

// Reveal panels and highlight the nav item for the section crossing the middle of the viewport.
// A centre-line margin (not a ratio threshold) keeps tall sections working.
const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      entry.target.classList.toggle('is-visible', entry.isIntersecting);
      if (entry.isIntersecting) {
        const key = entry.target.dataset.nav ?? entry.target.id;
        navLinks.forEach((a) => a.classList.toggle('is-active', a.hash === `#${key}`));
      }
    }
  },
  { rootMargin: '-45% 0px -45% 0px' }
);
sections.forEach((s) => observer.observe(s));
