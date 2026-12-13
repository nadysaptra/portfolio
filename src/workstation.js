import * as THREE from 'three';
import { PALETTE, lit, box, screen, screenMaterial, glowTexture, contactShadow } from './props-kit.js';

/**
 * The developer's corner of the clearing, all built in code:
 * a desk with a laptop on a stand, two monitors, mechanical keyboard, mouse, webcam, desk lamp,
 * USB hub with an SSD and flash drive, Raspberry Pi, test phones (iPhone + Android), notebook,
 * headphones and a steaming mug, an ergonomic chair, a small home-lab rack (router, switch,
 * servers, NAS, UPS), a whiteboard on an easel, and a stack of study books with a graduation cap.
 */

// ── Screens ──────────────────────────────────────────────────────────────────

const CODE = [
  [['#7f8c98', "{% comment %} 360&5 · product hero {% endcomment %}"]],
  [['#e3a857', '<section '], ['#9cc7ff', 'class'], ['#e8e3d3', '='], ['#a8d59b', '"hero hero--split"'], ['#e3a857', '>']],
  [['#e8e3d3', '  '], ['#c792ea', "{% render "], ['#a8d59b', "'product-media'"], ['#e8e3d3', ', product: product '], ['#c792ea', '%}']],
  [['#e8e3d3', '  '], ['#e3a857', '<h1 '], ['#9cc7ff', 'class'], ['#e8e3d3', '='], ['#a8d59b', '"hero__title"'], ['#e3a857', '>']],
  [['#e8e3d3', '    '], ['#c792ea', '{{ '], ['#e8e3d3', 'product.title '], ['#c792ea', '}}']],
  [['#e8e3d3', '  '], ['#e3a857', '</h1>']],
  [['#e8e3d3', '  '], ['#c792ea', '{{ '], ['#e8e3d3', 'product.price '], ['#9cc7ff', '| money '], ['#c792ea', '}}']],
  [['#e8e3d3', '  '], ['#c792ea', "{% render "], ['#a8d59b', "'buy-buttons'"], ['#e8e3d3', ', block: block '], ['#c792ea', '%}']],
  [['#e3a857', '</section>']],
  [],
  [['#7f8c98', '// Lazy-load the gallery once it is near the viewport']],
  [['#c792ea', 'const '], ['#e8e3d3', 'io = '], ['#c792ea', 'new '], ['#9cc7ff', 'IntersectionObserver'], ['#e8e3d3', '(load, {']],
  [['#e8e3d3', '  rootMargin: '], ['#a8d59b', "'200px'"], ['#e8e3d3', ','], ['#e8e3d3', ' });']],
];

/** Laptop: an editor that types the snippet out, then starts over. */
function laptopScreen() {
  const total = CODE.reduce((n, line) => n + line.reduce((m, [, s]) => m + s.length, 0) + 1, 0);
  return screen(640, 400, (ctx, w, h, t) => {
    ctx.fillStyle = '#1b1f24';
    ctx.fillRect(0, 0, w, h);
    // Title bar with traffic lights and the file tab.
    ctx.fillStyle = '#14171b';
    ctx.fillRect(0, 0, w, 34);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(20 + i * 20, 17, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#1b1f24';
    ctx.fillRect(90, 6, 190, 28);
    ctx.fillStyle = '#c9c4b5';
    ctx.font = '15px Menlo, monospace';
    ctx.fillText('sections/hero.liquid', 104, 25);

    // Characters typed so far (each line ends with one extra for the newline); holds when done.
    let left = Math.floor((t * 22) % (total + 60));
    let cursorDrawn = false;
    ctx.font = '16px Menlo, monospace';
    CODE.forEach((line, row) => {
      const y = 66 + row * 25;
      ctx.fillStyle = '#4a525c';
      ctx.fillText(String(row + 1).padStart(2, ' '), 12, y);
      let x = 46;
      for (const [color, text] of line) {
        if (left <= 0) break;
        const part = text.slice(0, left);
        ctx.fillStyle = color;
        ctx.fillText(part, x, y);
        x += ctx.measureText(part).width;
        left -= part.length;
      }
      if (left > 0) {
        left -= 1;
      } else if (!cursorDrawn) {
        cursorDrawn = true;
        if (Math.floor(t * 2) % 2 === 0) {
          ctx.fillStyle = '#e3a857';
          ctx.fillRect(x + 1, y - 14, 9, 18);
        }
      }
    });
  });
}

/** Monitor: a storefront wireframe in the browser, with a gentle auto-scroll. */
function monitorScreen() {
  return screen(640, 380, (ctx, w, h, t) => {
    ctx.fillStyle = '#f3efe6';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e2ddd1';
    ctx.fillRect(0, 0, w, 30);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(70, 7, 380, 17);
    ctx.fillStyle = '#8a857a';
    ctx.font = '12px Helvetica, Arial, sans-serif';
    ctx.fillText('store.example.com', 80, 20);

    const scroll = (Math.sin(t * 0.25) * 0.5 + 0.5) * 120;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 30, w, h - 30);
    ctx.clip();
    ctx.translate(0, 30 - scroll);
    // Header, hero, product grid.
    ctx.fillStyle = '#1f2a24';
    ctx.fillRect(0, 0, w, 44);
    ctx.fillStyle = '#f1ead9';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText('Forest & Co.', 24, 28);
    ctx.fillStyle = '#c9b48a';
    ctx.fillRect(0, 44, w, 150);
    ctx.fillStyle = '#1f2a24';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText('New season, slow made.', 30, 112);
    ctx.fillStyle = '#e3a857';
    ctx.fillRect(30, 132, 120, 34);
    for (let i = 0; i < 6; i++) {
      const x = 24 + (i % 3) * 200;
      const y = 214 + Math.floor(i / 3) * 170;
      ctx.fillStyle = ['#d8cdb6', '#b7c4b0', '#d9b9a0'][i % 3];
      ctx.fillRect(x, y, 180, 120);
      ctx.fillStyle = '#3a3a36';
      ctx.fillRect(x, y + 130, 120, 10);
      ctx.fillStyle = '#8a857a';
      ctx.fillRect(x, y + 148, 60, 8);
    }
    ctx.restore();
  });
}

/** Phone: the Jelajah Magelang app — a map with pins and a destination card. */
function phoneScreen() {
  return screen(200, 400, (ctx, w, h, t) => {
    ctx.fillStyle = '#cfe0c7';
    ctx.fillRect(0, 0, w, h);
    // Map roads and river.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, 120);
    ctx.bezierCurveTo(80, 140, 120, 60, 200, 90);
    ctx.moveTo(60, 0);
    ctx.lineTo(110, 400);
    ctx.stroke();
    ctx.strokeStyle = '#9cc7e8';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, 250);
    ctx.bezierCurveTo(70, 220, 130, 300, 200, 260);
    ctx.stroke();
    // Pins; the selected one bounces.
    [
      [40, 170, 0],
      [150, 140, 0],
      [100, 210, 1],
    ].forEach(([x, y, selected]) => {
      const bob = selected ? Math.abs(Math.sin(t * 3)) * 8 : 0;
      ctx.fillStyle = selected ? '#d9542b' : '#2f6f5e';
      ctx.beginPath();
      ctx.arc(x, y - 14 - bob, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - 7, y - 10 - bob);
      ctx.lineTo(x + 7, y - 10 - bob);
      ctx.lineTo(x, y - bob);
      ctx.fill();
    });
    // App bar and bottom card.
    ctx.fillStyle = '#2f6f5e';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px Helvetica, Arial, sans-serif';
    ctx.fillText('Jelajah Magelang', 14, 30);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10, 290, w - 20, 96);
    ctx.fillStyle = '#1f2a24';
    ctx.font = 'bold 15px Helvetica, Arial, sans-serif';
    ctx.fillText('Borobudur Temple', 22, 318);
    ctx.fillStyle = '#6b6b66';
    ctx.font = '12px Helvetica, Arial, sans-serif';
    ctx.fillText('Heritage · 3.2 km away', 22, 340);
    ctx.fillStyle = '#e3a857';
    ctx.fillRect(22, 352, 80, 22);
  });
}

/** Tablet: the crop-yield portal — bars growing season by season. */

/** Second monitor: a terminal running checks and a theme deploy, line by line. */
const TERMINAL = [
  ['#7fae8f', '$ shopify theme check'],
  ['#c9c4b5', '  Checking 148 files…'],
  ['#a8d59b', '  ✓ No offenses found'],
  ['#7fae8f', '$ npm run build'],
  ['#c9c4b5', '  vite building for production…'],
  ['#a8d59b', '  ✓ built in 1.4s'],
  ['#7fae8f', '$ shopify theme push --store example'],
  ['#c9c4b5', '  Uploading theme files…'],
  ['#a8d59b', '  ✓ Theme pushed to preview'],
  ['#e3a857', '  → Preview link copied'],
];

function terminalScreen() {
  return screen(640, 380, (ctx, w, h, t) => {
    ctx.fillStyle = '#0f1316';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1a1f24';
    ctx.fillRect(0, 0, w, 30);
    ctx.fillStyle = '#8a857a';
    ctx.font = '14px Menlo, monospace';
    ctx.fillText('zsh — ~/projects/storefront', 20, 20);
    const shown = Math.floor((t * 1.4) % (TERMINAL.length + 4));
    ctx.font = '17px Menlo, monospace';
    TERMINAL.slice(0, Math.min(shown, TERMINAL.length)).forEach(([color, text], i) => {
      ctx.fillStyle = color;
      ctx.fillText(text, 18, 62 + i * 30);
    });
    if (shown < TERMINAL.length && Math.floor(t * 2) % 2 === 0) {
      ctx.fillStyle = '#e3a857';
      ctx.fillRect(18, 62 + shown * 30 - 15, 10, 19);
    }
  });
}

/** Android test phone: the nJelajahi Wonosobo app, a list of destinations. */
function androidScreen() {
  const places = [
    ['Dieng Plateau', 'Highland · 26 km'],
    ['Telaga Warna', 'Lake · 27 km'],
    ['Sikunir Hill', 'Sunrise · 30 km'],
    ['Kalianget Hot Spring', 'Bath · 3 km'],
  ];
  return screen(200, 400, (ctx, w, h, t) => {
    ctx.fillStyle = '#f4f1ea';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c2572f';
    ctx.fillRect(0, 0, w, 52);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Helvetica, Arial, sans-serif';
    ctx.fillText('nJelajahi Wonosobo', 12, 32);
    const highlight = Math.floor(t * 0.5) % places.length;
    places.forEach(([name, meta], i) => {
      const y = 66 + i * 80;
      ctx.fillStyle = i === highlight ? '#ffe9d6' : '#ffffff';
      ctx.fillRect(10, y, w - 20, 68);
      ctx.fillStyle = ['#7fae8f', '#6fb3ee', '#e3a857', '#c9b48a'][i];
      ctx.fillRect(18, y + 10, 48, 48);
      ctx.fillStyle = '#1f2a24';
      ctx.font = 'bold 12px Helvetica, Arial, sans-serif';
      ctx.fillText(name, 74, y + 30);
      ctx.fillStyle = '#6b6b66';
      ctx.font = '11px Helvetica, Arial, sans-serif';
      ctx.fillText(meta, 74, y + 48);
    });
  });
}

/** Whiteboard: a hand-drawn storefront architecture sketch, drawn once. */
function whiteboardTexture() {
  const w = 1024;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f4f3ee';
  ctx.fillRect(0, 0, w, h);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const hand = (size) => `${size}px "Marker Felt", "Chalkboard SE", "Comic Sans MS", cursive`;

  ctx.fillStyle = '#1f3b57';
  ctx.font = hand(44);
  ctx.fillText('Storefront architecture', 40, 70);

  const node = (x, y, label, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.strokeRect(x, y, 210, 86);
    ctx.fillStyle = color;
    ctx.font = hand(30);
    ctx.fillText(label, x + 18, y + 54);
  };
  const arrow = (x1, y1, x2, y2, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    const a = Math.atan2(y2 - y1, x2 - x1);
    ctx.lineTo(x2 - 18 * Math.cos(a - 0.4), y2 - 18 * Math.sin(a - 0.4));
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 18 * Math.cos(a + 0.4), y2 - 18 * Math.sin(a + 0.4));
    ctx.stroke();
  };
  node(40, 130, 'Liquid theme', '#1f3b57');
  node(40, 300, 'Sections', '#1f3b57');
  node(390, 215, 'Shopify Plus', '#2f6f5e');
  node(740, 130, 'Storefront API', '#c2572f');
  node(740, 300, 'CDN · cache', '#c2572f');
  arrow(250, 173, 390, 240, '#1f3b57');
  arrow(250, 343, 390, 280, '#1f3b57');
  arrow(600, 240, 740, 175, '#2f6f5e');
  arrow(600, 280, 740, 340, '#2f6f5e');
  ctx.fillStyle = '#1f3b57';
  ctx.font = hand(28);
  ctx.fillText('✓ LCP under 2.5s    ✓ a11y AA    ✓ no layout shift', 40, 470);

  // Sticky notes.
  [
    [640, 430, '#ffe27a', 'ship it!'],
    [800, 460, '#ffb3c7', 'test on Safari'],
    [470, 500, '#b8e2c8', 'review PR'],
  ].forEach(([x, y, color, text], i) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((i - 1) * 0.06);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 150, 120);
    ctx.fillStyle = '#3a3a36';
    ctx.font = hand(24);
    ctx.fillText(text, 14, 64);
    ctx.restore();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// ── Small parts ──────────────────────────────────────────────────────────────

const device = () => lit(PALETTE.device, { roughness: 0.5, metalness: 0.3 });

function cable(points, color = 0x1d1f22, radius = 0.006) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 40, radius, 5), lit(color, { roughness: 0.6 }));
}

function monitor(texture, width = 0.6, height = 0.36) {
  const group = new THREE.Group();
  const frame = box(width + 0.04, height + 0.04, 0.03, device());
  frame.position.y = 0.42;
  group.add(frame);
  const display = new THREE.Mesh(new THREE.PlaneGeometry(width, height), screenMaterial(texture));
  display.position.set(0, 0.42, 0.016);
  group.add(display);
  const neck = box(0.05, 0.24, 0.04, device());
  neck.position.set(0, 0.14, -0.03);
  group.add(neck);
  const foot = box(0.24, 0.02, 0.16, device());
  foot.position.y = 0.01;
  group.add(foot);
  return group;
}

/** Mechanical keyboard: a case plus instanced keycaps, with a few accent keys. */
function keyboard() {
  const group = new THREE.Group();
  const base = box(0.44, 0.025, 0.15, lit(0x2c3036));
  base.position.y = 0.012;
  group.add(base);
  const rows = 5;
  const cols = 14;
  const caps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.024, 0.014, 0.022), lit(0xe8e1d0), rows * cols);
  const dummy = new THREE.Object3D();
  const accent = new THREE.Color(0xe3a857);
  const grey = new THREE.Color(0x8b8f94);
  let i = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      dummy.position.set(-0.195 + c * 0.03, 0.032, -0.055 + r * 0.028);
      dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);
      if ((r === 0 && c === 0) || (r === 4 && c === cols - 1)) caps.setColorAt(i, accent);
      else if (r === 4 && c > 3 && c < 10) caps.setColorAt(i, grey);
      else caps.setColorAt(i, new THREE.Color(0xe8e1d0));
      i++;
    }
  }
  group.add(caps);
  return group;
}

/** Ergonomic office chair: five-star base, gas lift, contoured seat and mesh back. */
function chair() {
  const group = new THREE.Group();
  const frame = lit(0x24282d, { roughness: 0.6, metalness: 0.2 });
  const fabric = lit(0x3e4a52);
  for (let i = 0; i < 5; i++) {
    const leg = box(0.28, 0.025, 0.04, frame);
    const a = (i / 5) * Math.PI * 2;
    leg.position.set(Math.cos(a) * 0.14, 0.06, Math.sin(a) * 0.14);
    leg.rotation.y = -a;
    group.add(leg);
    const wheel = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), frame);
    wheel.position.set(Math.cos(a) * 0.27, 0.025, Math.sin(a) * 0.27);
    group.add(wheel);
  }
  const lift = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.32, 8), frame);
  lift.position.y = 0.22;
  group.add(lift);
  const seat = box(0.46, 0.07, 0.44, fabric);
  seat.position.y = 0.42;
  group.add(seat);
  // Back (towards +Z, away from the desk), reclined slightly, with lumbar curve.
  const back = box(0.42, 0.52, 0.05, fabric);
  back.position.set(0, 0.74, 0.22);
  back.rotation.x = -0.18;
  group.add(back);
  const lumbar = box(0.36, 0.08, 0.04, frame);
  lumbar.position.set(0, 0.6, 0.2);
  lumbar.rotation.x = -0.18;
  group.add(lumbar);
  const head = box(0.26, 0.12, 0.05, fabric);
  head.position.set(0, 1.08, 0.28);
  head.rotation.x = -0.18;
  group.add(head);
  for (const x of [-0.25, 0.25]) {
    const post = box(0.03, 0.18, 0.03, frame);
    post.position.set(x, 0.53, 0.02);
    group.add(post);
    const pad = box(0.06, 0.03, 0.24, frame);
    pad.position.set(x, 0.63, -0.02);
    group.add(pad);
  }
  return group;
}

/** Headphones hung on a hook at the side of the desk. */
function headphones() {
  const group = new THREE.Group();
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 6, 16, Math.PI), lit(0x24282d));
  band.position.y = 0.0;
  group.add(band);
  for (const x of [-0.09, 0.09]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.035, 12), lit(0x2f6f5e));
    cup.rotation.z = Math.PI / 2;
    cup.position.set(x, -0.02, 0);
    group.add(cup);
  }
  return group;
}

/** Articulated desk lamp clamped to the desk, with a warm spotlight. */
function deskLamp() {
  const group = new THREE.Group();
  const metal = lit(0x2c3036, { metalness: 0.4, roughness: 0.4 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.025, 12), metal);
  base.position.y = 0.012;
  group.add(base);
  const lower = box(0.02, 0.36, 0.02, metal);
  lower.position.set(0, 0.17, 0.04);
  lower.rotation.x = 0.25;
  group.add(lower);
  const upper = box(0.02, 0.32, 0.02, metal);
  upper.position.set(0, 0.4, 0.2);
  upper.rotation.x = 1.15;
  group.add(upper);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.1, 12, 1, true), lit(0xe3a857, { side: THREE.DoubleSide }));
  shade.position.set(0, 0.42, 0.36);
  shade.rotation.x = 0.5;
  group.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe2a8 }));
  bulb.position.set(0, 0.4, 0.37);
  group.add(bulb);
  const light = new THREE.SpotLight(0xffd39a, 6, 2.2, 0.75, 0.6, 1.4);
  light.position.set(0, 0.4, 0.37);
  light.target.position.set(0, -0.2, 0.55);
  group.add(light, light.target);
  return group;
}

function raspberryPi() {
  const group = new THREE.Group();
  group.add(box(0.085, 0.006, 0.056, lit(0x1e7a4a)));
  const soc = box(0.018, 0.005, 0.018, lit(0x9aa0a6, { metalness: 0.5 }));
  soc.position.set(-0.01, 0.006, 0);
  group.add(soc);
  const usb = box(0.02, 0.016, 0.03, lit(0xb9b4a6, { metalness: 0.5 }));
  usb.position.set(0.033, 0.011, 0.005);
  group.add(usb);
  return group;
}

/**
 * Status LEDs for everything with lights (hub, Pi, router, switch, servers, NAS, UPS),
 * in one instanced mesh so they can all blink cheaply.
 */
export function ledStrip() {
  const leds = [];
  return {
    add(parent, position, color, rate = 1, steady = false) {
      leds.push({ parent, position: new THREE.Vector3(...position), color: new THREE.Color(color), rate, steady, seed: Math.random() * 10 });
    },
    build(scene) {
      const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.008, 0.008, 0.004), new THREE.MeshBasicMaterial(), leds.length);
      const world = new THREE.Vector3();
      const m = new THREE.Matrix4();
      leds.forEach((led, i) => {
        led.parent.updateWorldMatrix(true, false);
        world.copy(led.position).applyMatrix4(led.parent.matrixWorld);
        m.makeTranslation(world.x, world.y, world.z);
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, led.color);
      });
      scene.add(mesh);
      const off = new THREE.Color(0x1a1d20);
      const c = new THREE.Color();
      return (t) => {
        leds.forEach((led, i) => {
          // Network-style flicker: mostly on, with quick irregular blinks.
          const on = led.steady || Math.sin(t * led.rate * 7 + led.seed) + Math.sin(t * led.rate * 13.7 + led.seed * 2) > -0.6;
          mesh.setColorAt(i, on ? led.color : c.copy(led.color).lerp(off, 0.85));
        });
        mesh.instanceColor.needsUpdate = true;
      };
    },
  };
}

// ── Desk ─────────────────────────────────────────────────────────────────────

/**
 * The full desk setup. Local frame: desk centred at the origin, top surface at y = 0.75,
 * the seat side towards +Z. Returns the group plus an update(t) for screens, LEDs and steam.
 */
export function buildWorkstation(leds) {
  const group = new THREE.Group();
  group.name = 'Workstation';
  const wood = lit(PALETTE.wood);
  const woodDark = lit(PALETTE.woodDark);
  const TOP = 0.75;

  const screens = {
    laptop: laptopScreen(),
    monitor: monitorScreen(),
    terminal: terminalScreen(),
    phone: phoneScreen(),
    android: androidScreen(),
  };

  // Desk: wide top on two A-frame trestles.
  const top = box(1.9, 0.05, 0.78, wood);
  top.position.y = TOP - 0.025;
  group.add(top);
  for (const x of [-0.82, 0.82]) {
    for (const tilt of [-0.18, 0.18]) {
      const leg = box(0.05, 0.74, 0.05, woodDark);
      leg.position.set(x, 0.36, tilt * 1.3);
      leg.rotation.x = tilt;
      group.add(leg);
    }
    const brace = box(0.04, 0.04, 0.5, woodDark);
    brace.position.set(x, 0.18, 0);
    group.add(brace);
  }

  // Laptop on a stand, left.
  const stand = new THREE.Group();
  const standMat = lit(0xb9b4a6, { metalness: 0.6, roughness: 0.35 });
  const plate = box(0.3, 0.012, 0.24, standMat);
  plate.position.set(0, 0.11, 0);
  plate.rotation.x = 0.28;
  stand.add(plate);
  for (const x of [-0.12, 0.12]) {
    const strut = box(0.015, 0.13, 0.015, standMat);
    strut.position.set(x, 0.06, -0.06);
    stand.add(strut);
  }
  const laptop = new THREE.Group();
  laptop.add(box(0.36, 0.018, 0.25, device()));
  const lid = new THREE.Group();
  const lidBack = box(0.36, 0.24, 0.012, device());
  lidBack.position.y = 0.12;
  lid.add(lidBack);
  const laptopDisplay = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.215), screenMaterial(screens.laptop.texture));
  laptopDisplay.position.set(0, 0.12, 0.007);
  lid.add(laptopDisplay);
  lid.position.set(0, 0.01, -0.12);
  lid.rotation.x = -0.45;
  laptop.add(lid);
  laptop.position.set(0, 0.125, 0.01);
  laptop.rotation.x = 0.28;
  stand.add(laptop);
  stand.position.set(-0.6, TOP, -0.08);
  stand.rotation.y = 0.25;
  group.add(stand);

  // Two monitors: storefront in the middle, terminal angled in on the right.
  const main = monitor(screens.monitor.texture);
  main.position.set(0.02, TOP, -0.24);
  group.add(main);
  const side = monitor(screens.terminal.texture, 0.5, 0.3);
  side.position.set(0.66, TOP, -0.12);
  side.rotation.y = -0.5;
  group.add(side);

  // Webcam on the main monitor, sticky notes on its bezel.
  const webcam = new THREE.Group();
  webcam.add(box(0.09, 0.03, 0.03, device()));
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.009, 10), new THREE.MeshBasicMaterial({ color: 0x0b1a2a }));
  lens.position.z = 0.016;
  webcam.add(lens);
  webcam.position.set(0.02, TOP + 0.64, -0.23);
  group.add(webcam);
  leds.add(webcam, [0.025, 0, 0.016], 0x37d67a, 0, true);
  [
    [0.25, TOP + 0.27, 0xffe27a, 0.08],
    [0.25, TOP + 0.21, 0xffb3c7, -0.1],
  ].forEach(([x, y, color, r]) => {
    const note = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.05), new THREE.MeshBasicMaterial({ color }));
    note.position.set(x, y, -0.205);
    note.rotation.z = r;
    group.add(note);
  });

  // Keyboard, mouse pad and mouse.
  const keys = keyboard();
  keys.position.set(0.02, TOP, 0.16);
  group.add(keys);
  const pad = box(0.26, 0.004, 0.22, lit(0x2a2f35));
  pad.position.set(0.44, TOP + 0.002, 0.17);
  group.add(pad);
  const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), lit(0x2c3036, { roughness: 0.4 }));
  mouse.scale.set(0.85, 0.45, 1.3);
  mouse.position.set(0.44, TOP + 0.016, 0.18);
  group.add(mouse);

  // USB-C hub / dock with an SSD and a flash drive plugged in, and a Raspberry Pi.
  const hub = box(0.16, 0.022, 0.06, lit(0x8b8f94, { metalness: 0.6, roughness: 0.35 }));
  hub.position.set(-0.3, TOP + 0.011, -0.27);
  group.add(hub);
  for (let i = 0; i < 3; i++) leds.add(hub, [-0.05 + i * 0.02, 0.006, 0.031], i === 2 ? 0x6fb3ee : 0x37d67a, 1.2 + i * 0.3);
  const ssd = box(0.07, 0.012, 0.1, lit(0x3a4148));
  ssd.position.set(-0.12, TOP + 0.006, -0.3);
  ssd.rotation.y = 0.2;
  group.add(ssd);
  leds.add(ssd, [0.03, 0.007, 0.04], 0x6fb3ee, 2.2);
  const flash = box(0.05, 0.01, 0.018, lit(0xc2572f));
  flash.position.set(-0.4, TOP + 0.011, -0.22);
  flash.rotation.y = Math.PI / 2;
  group.add(flash);
  const pi = raspberryPi();
  pi.position.set(-0.82, TOP + 0.003, 0.05);
  pi.rotation.y = 0.4;
  group.add(pi);
  leds.add(pi, [-0.035, 0.005, -0.02], 0xff3b30, 0, true);
  leds.add(pi, [-0.035, 0.005, -0.008], 0x37d67a, 2.6);

  // Cables: laptop, monitors and Pi into the hub, then off the back edge.
  group.add(
    cable([[-0.38, TOP + 0.01, -0.27], [-0.48, TOP + 0.03, -0.18], [-0.56, TOP + 0.09, -0.12]]),
    cable([[-0.22, TOP + 0.01, -0.27], [-0.1, TOP + 0.01, -0.33], [0.02, TOP + 0.05, -0.3]]),
    cable([[-0.22, TOP + 0.01, -0.28], [0.3, TOP + 0.005, -0.34], [0.62, TOP + 0.05, -0.2]]),
    cable([[-0.38, TOP + 0.01, -0.25], [-0.6, TOP + 0.005, -0.05], [-0.78, TOP + 0.01, 0.04]]),
    cable([[-0.3, TOP + 0.01, -0.3], [-0.3, TOP, -0.39], [-0.32, TOP - 0.3, -0.42], [-0.4, 0.02, -0.5]])
  );

  // Phones: iPhone flat on the desk, Android on a little stand.
  const iphone = new THREE.Group();
  iphone.add(box(0.075, 0.01, 0.15, device()));
  const iphoneDisplay = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.138), screenMaterial(screens.phone.texture));
  iphoneDisplay.rotation.x = -Math.PI / 2;
  iphoneDisplay.position.y = 0.0055;
  iphone.add(iphoneDisplay);
  iphone.position.set(0.78, TOP + 0.005, 0.24);
  iphone.rotation.y = -0.3;
  group.add(iphone);

  const android = new THREE.Group();
  const holder = box(0.07, 0.012, 0.06, lit(0x8b8f94, { metalness: 0.5 }));
  android.add(holder);
  const androidBody = new THREE.Group();
  androidBody.add(box(0.075, 0.155, 0.009, device()));
  const androidDisplay = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.14), screenMaterial(screens.android.texture));
  androidDisplay.position.z = 0.005;
  androidBody.add(androidDisplay);
  androidBody.position.set(0, 0.08, 0);
  androidBody.rotation.x = -0.25;
  android.add(androidBody);
  android.position.set(-0.32, TOP + 0.006, 0.02);
  android.rotation.y = 0.2;
  group.add(android);

  // Notebook and pen, coffee mug with steam.
  const notebook = box(0.15, 0.015, 0.21, lit(0x2f6f5e));
  notebook.position.set(-0.55, TOP + 0.008, 0.25);
  notebook.rotation.y = -0.15;
  group.add(notebook);
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.13, 6), lit(0xe3a857));
  pen.rotation.z = Math.PI / 2;
  pen.rotation.y = 0.5;
  pen.position.set(-0.45, TOP + 0.02, 0.26);
  group.add(pen);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.09, 12), lit(0xe8e1d0));
  mug.position.set(0.74, TOP + 0.045, -0.0);
  group.add(mug);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 10), lit(0xe8e1d0));
  handle.position.set(0.78, TOP + 0.05, 0);
  handle.rotation.y = Math.PI / 2;
  group.add(handle);
  const steamMap = glowTexture();
  const steam = Array.from({ length: 5 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamMap, color: 0xe9e4d8, transparent: true, depthWrite: false }));
    group.add(s);
    return s;
  });

  // Headphones hanging on the right end, desk lamp at the back-left corner.
  const cans = headphones();
  cans.position.set(0.97, TOP - 0.1, 0.1);
  cans.rotation.y = Math.PI / 2;
  group.add(cans);
  const lamp = deskLamp();
  lamp.position.set(-0.78, TOP, -0.3);
  lamp.rotation.y = 0.5;
  group.add(lamp);

  // Ergonomic chair pulled up to the desk.
  const seat = chair();
  // Swivelled out to the side, as if just stood up, so it doesn't hide the desk.
  seat.position.set(0.45, 0, 0.72);
  seat.rotation.y = 0.6;
  group.add(seat);

  const deskShadow = contactShadow(2.4, 1.3);
  const chairShadow = contactShadow(0.8, 0.8, 0.45);
  chairShadow.position.set(0.45, 0.02, 0.72);
  group.add(deskShadow, chairShadow);

  // Soft screen glow onto the desk and keyboard.
  const glow = new THREE.PointLight(0x9cc7ff, 1.6, 2.4, 1.5);
  glow.position.set(0.1, TOP + 0.35, 0.25);
  group.add(glow);

  return {
    group,
    /** redrawScreens: whether to repaint the device screens this frame (props.js throttles it). */
    update(t, redrawScreens) {
      if (redrawScreens) {
        for (const s of Object.values(screens)) s.redraw(t);
      }
      steam.forEach((s, i) => {
        const life = (t * 0.35 + i / steam.length) % 1;
        s.position.set(0.74 + Math.sin(t * 1.5 + i) * 0.02 * life, TOP + 0.1 + life * 0.25, Math.cos(t + i) * 0.015 * life);
        s.scale.setScalar(0.04 + life * 0.08);
        s.material.opacity = Math.sin(life * Math.PI) * 0.35;
      });
    },
  };
}

// ── Home lab ─────────────────────────────────────────────────────────────────

/** A small open rack: router on top, switch, two 1U servers, a NAS and a UPS, all blinking. */
export function buildHomelab(leds) {
  const group = new THREE.Group();
  group.name = 'Homelab';
  const frame = lit(0x1f2327, { metalness: 0.4, roughness: 0.5 });
  const W = 0.56;
  const D = 0.5;
  const H = 1.0;
  // Four posts and top/bottom plates.
  for (const x of [-W / 2, W / 2]) {
    for (const z of [-D / 2, D / 2]) {
      const post = box(0.03, H, 0.03, frame);
      post.position.set(x, H / 2, z);
      group.add(post);
    }
  }
  for (const y of [0.03, H]) {
    const plate = box(W + 0.03, 0.03, D + 0.03, frame);
    plate.position.y = y;
    group.add(plate);
  }

  const unit = (y, h, color, name) => {
    const u = box(W - 0.04, h, D - 0.06, lit(color, { metalness: 0.3, roughness: 0.5 }));
    u.position.y = y;
    u.name = name;
    group.add(u);
    return u;
  };

  // UPS at the bottom with a small display.
  const ups = unit(0.13, 0.17, 0x2a2e33, 'UPS');
  const upsScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.04), new THREE.MeshBasicMaterial({ color: 0x6fd3a0 }));
  upsScreen.position.set(-0.12, 0.02, (D - 0.06) / 2 + 0.002);
  ups.add(upsScreen);
  leds.add(ups, [0.18, 0.04, (D - 0.06) / 2 + 0.003], 0x37d67a, 0, true);

  // NAS with four drive bays, each with an activity light.
  const nas = unit(0.38, 0.22, 0x33383e, 'NAS');
  for (let i = 0; i < 4; i++) {
    const bay = box(0.1, 0.16, 0.005, lit(0x22262b));
    bay.position.set(-0.18 + i * 0.12, 0, (D - 0.06) / 2 + 0.003);
    nas.add(bay);
    leds.add(nas, [-0.18 + i * 0.12, 0.06, (D - 0.06) / 2 + 0.007], 0x6fb3ee, 1.5 + i * 0.4);
  }

  // Two 1U servers.
  for (const [y, rate] of [
    [0.56, 1.1],
    [0.64, 1.7],
  ]) {
    const server = unit(y, 0.06, 0x3a4148, 'Server');
    for (let i = 0; i < 4; i++) leds.add(server, [0.12 + i * 0.03, 0, (D - 0.06) / 2 + 0.003], i === 0 ? 0x37d67a : 0xe3a857, rate + i * 0.5);
  }

  // Network switch with a row of port lights.
  const sw = unit(0.76, 0.045, 0x2c3036, 'Switch');
  for (let i = 0; i < 12; i++) leds.add(sw, [-0.22 + i * 0.035, 0.012, (D - 0.06) / 2 + 0.003], 0x37d67a, 1.4 + (i % 5) * 0.45);

  // Router on top with antennas.
  const router = new THREE.Group();
  router.add(box(0.3, 0.04, 0.2, lit(0xe8e1d0)));
  for (const x of [-0.12, -0.04, 0.04, 0.12]) {
    const antenna = box(0.012, 0.16, 0.012, lit(0x2c3036));
    antenna.position.set(x, 0.09, -0.09);
    antenna.rotation.z = x * 1.2;
    router.add(antenna);
  }
  router.position.y = H + 0.035;
  group.add(router);
  group.add(contactShadow(0.95, 0.85, 0.6));
  for (let i = 0; i < 4; i++) leds.add(router, [-0.09 + i * 0.06, 0.005, 0.101], i === 0 ? 0x37d67a : 0x6fb3ee, i === 0 ? 0 : 1.8 + i * 0.4, i === 0);

  return group;
}

// ── Whiteboard ───────────────────────────────────────────────────────────────

/** Whiteboard on an easel, with markers on the tray. Board faces +Z. */
export function buildWhiteboard() {
  const group = new THREE.Group();
  group.name = 'Whiteboard';
  const frame = lit(0x9aa0a6, { metalness: 0.5, roughness: 0.4 });
  const BW = 1.5;
  const BH = 0.94;
  const bottom = 0.62;
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(BW, BH),
    new THREE.MeshStandardMaterial({ map: whiteboardTexture(), roughness: 0.5 })
  );
  board.position.y = bottom + BH / 2;
  group.add(board);
  const back = box(BW + 0.04, BH + 0.04, 0.02, frame);
  back.position.set(0, bottom + BH / 2, -0.012);
  group.add(back);
  // Easel legs: two front, one back.
  for (const x of [-0.6, 0.6]) {
    const leg = box(0.035, 1.7, 0.035, frame);
    leg.position.set(x, 0.84, -0.06);
    leg.rotation.x = 0.07;
    group.add(leg);
  }
  const rear = box(0.035, 1.6, 0.035, frame);
  rear.position.set(0, 0.78, -0.42);
  rear.rotation.x = -0.45;
  group.add(rear);
  const shadow = contactShadow(1.7, 0.75, 0.45);
  shadow.position.z = -0.15;
  group.add(shadow);
  const tray = box(BW * 0.8, 0.025, 0.07, frame);
  tray.position.set(0, bottom - 0.01, 0.03);
  group.add(tray);
  [0x1f3b57, 0xc2572f, 0x2f6f5e].forEach((color, i) => {
    const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.12, 8), lit(color));
    marker.rotation.z = Math.PI / 2;
    marker.position.set(-0.3 + i * 0.16, bottom + 0.012, 0.04);
    group.add(marker);
  });
  // A light so the board reads at night.
  const light = new THREE.SpotLight(0xfff1d6, 4, 3, 0.6, 0.7, 1.2);
  light.position.set(0, bottom + BH + 0.6, 1.0);
  light.target.position.set(0, bottom + BH / 2, 0);
  group.add(light, light.target);
  return group;
}


// ── Studies ──────────────────────────────────────────────────────────────────

/** A stack of textbooks with a graduation cap on top and a rolled diploma, for the Education stop. */
export function buildStudies() {
  const group = new THREE.Group();
  group.name = 'Studies';
  const books = [
    [0.3, 0.06, 0.22, 0x2f6f5e, 0.0],
    [0.28, 0.05, 0.2, 0xc2572f, 0.12],
    [0.26, 0.055, 0.19, 0x1f3b57, -0.08],
    [0.24, 0.045, 0.18, 0xe3a857, 0.2],
  ];
  let y = 0;
  for (const [w, h, d, color, turn] of books) {
    const book = new THREE.Group();
    book.add(box(w, h, d, lit(color)));
    // Paper edge on the open side.
    const pages = box(w - 0.02, h - 0.012, 0.01, lit(0xf1ead9));
    pages.position.z = d / 2;
    book.add(pages);
    book.position.y = y + h / 2;
    book.rotation.y = turn;
    group.add(book);
    y += h;
  }

  // Mortarboard: cap, square board and a tassel.
  const cap = new THREE.Group();
  const black = lit(0x1d1f22);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.07, 12), black);
  crown.position.y = 0.035;
  cap.add(crown);
  const board = box(0.26, 0.012, 0.26, black);
  board.position.y = 0.075;
  board.rotation.y = Math.PI / 4;
  cap.add(board);
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 8), lit(0xe3a857));
  button.position.y = 0.086;
  cap.add(button);
  const cord = box(0.006, 0.006, 0.12, lit(0xe3a857));
  cord.position.set(0.04, 0.084, 0.04);
  cord.rotation.y = Math.PI / 4;
  cap.add(cord);
  const tassel = box(0.012, 0.07, 0.012, lit(0xe3a857));
  tassel.position.set(0.085, 0.05, 0.085);
  cap.add(tassel);
  cap.position.y = y;
  cap.rotation.y = 0.3;
  group.add(cap);

  // Rolled diploma with a ribbon, leaning against the stack.
  const diploma = new THREE.Group();
  diploma.add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 10), lit(0xf4f1ea)));
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 10), lit(0xc2572f));
  diploma.add(ribbon);
  diploma.rotation.z = Math.PI / 2;
  diploma.rotation.y = 0.5;
  diploma.position.set(0.02, 0.022, 0.2);
  group.add(diploma);

  return group;
}
