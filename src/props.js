import * as THREE from 'three';
import { PALETTE, lit, box, screen, screenMaterial, glowTexture, contactShadow } from './props-kit.js';
import { buildWorkstation, buildHomelab, buildWhiteboard, buildStudies, ledStrip } from './workstation.js';

/**
 * Software-engineer props built in code, low-poly to match the Forest House: the developer's
 * corner (desk setup, home-lab rack, whiteboard — see workstation.js), a tablet on a stump
 * showing the crop-yield dashboard, and a small car parked by the path.
 *
 * The house model is unlit, so these props use lit materials with their own moonlight
 * (and a little screen glow) to sit in the same night. Names are set so camera stops can
 * target them: 'Workstation', 'Homelab', 'Whiteboard', 'Studies', 'Tablet', 'Car'.
 */

// Spots checked for clear sightlines: power-line poles stand at (−4.5, −5.1) and (−7.2, 2.5).
const DESK_SPOT = { x: -6.6, z: 1.0, yaw: 0.35 };
// Rack sits to the desk's left, in the desk's own frame; whiteboard stands by the path facing −X.
const HOMELAB_OFFSET = { x: -1.45, z: -0.2, yaw: 0.3 };
// Kept south of the line from the About camera to the stairs, so it doesn't sit in that shot.
const WHITEBOARD_SPOT = { x: -6.5, z: -2.8, yaw: -Math.PI / 2 };
const STUDIES_STUMP = 'Stump002';
const CAR_SPOT = { x: -7.3, z: -4.7, yaw: -0.2 };
const TABLET_STUMP = 'Stump003';
// Beyond this camera distance the device screens are too small to read, so they stop redrawing.
const SCREEN_READ_DISTANCE = 14;

// ── Screens ──────────────────────────────────────────────────────────────────

function tabletScreen() {
  return screen(480, 340, (ctx, w, h, t) => {
    ctx.fillStyle = '#f6f4ee';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2f6f5e';
    ctx.fillRect(0, 0, 110, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Helvetica, Arial, sans-serif';
    ctx.fillText('Wonosobo', 16, 32);
    ['Dashboard', 'Harvests', 'Villages', 'Reports'].forEach((label, i) => {
      ctx.fillStyle = i === 0 ? '#e3a857' : 'rgba(255,255,255,0.75)';
      ctx.font = '13px Helvetica, Arial, sans-serif';
      ctx.fillText(label, 16, 74 + i * 30);
    });
    ctx.fillStyle = '#1f2a24';
    ctx.font = 'bold 18px Helvetica, Arial, sans-serif';
    ctx.fillText('Crop yield by season', 132, 38);
    // Bars ease between two seasons' worth of data rather than replaying from empty.
    const grow = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 0.6));
    const values = [0.45, 0.62, 0.55, 0.78, 0.7, 0.9];
    values.forEach((v, i) => {
      const bh = v * 220 * grow;
      ctx.fillStyle = i === values.length - 1 ? '#e3a857' : '#7fae8f';
      ctx.fillRect(140 + i * 54, 300 - bh, 34, bh);
    });
    ctx.strokeStyle = '#c9c4b5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(130, 300);
    ctx.lineTo(w - 20, 300);
    ctx.stroke();
  });
}

// ── Builders ─────────────────────────────────────────────────────────────────

function buildTablet(screens) {
  const group = new THREE.Group();
  group.name = 'Tablet';
  const device = lit(PALETTE.device, { roughness: 0.5, metalness: 0.3 });
  const body = box(0.5, 0.36, 0.025, device);
  group.add(body);
  const display = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.32), screenMaterial(screens.tablet.texture));
  display.position.z = 0.0135;
  group.add(display);
  // Leaning back on a little kickstand.
  const stand = box(0.2, 0.25, 0.015, device);
  stand.position.set(0, -0.04, -0.09);
  stand.rotation.x = 0.6;
  group.add(stand);
  group.rotation.x = -0.35;
  const glow = new THREE.PointLight(0xcfe8d8, 1.2, 1.5, 1.5);
  glow.position.set(0, 0.1, 0.3);
  group.add(glow);
  return group;
}

/** A rounded little hatchback: an extruded side profile, glass, wheels and warm headlights. */
function buildCar() {
  const group = new THREE.Group();
  group.name = 'Car';

  const profile = new THREE.Shape();
  profile.moveTo(-1.1, 0.18);
  profile.lineTo(1.05, 0.18);
  profile.quadraticCurveTo(1.18, 0.2, 1.16, 0.42);
  profile.lineTo(1.05, 0.58);
  profile.lineTo(0.45, 0.66);
  profile.quadraticCurveTo(0.25, 1.02, -0.1, 1.04);
  profile.lineTo(-0.72, 1.02);
  profile.quadraticCurveTo(-1.02, 1.0, -1.1, 0.7);
  profile.lineTo(-1.14, 0.3);
  profile.quadraticCurveTo(-1.14, 0.18, -1.1, 0.18);

  const width = 1.0;
  const bodyGeometry = new THREE.ExtrudeGeometry(profile, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 6,
  });
  bodyGeometry.translate(0, 0, -width / 2);
  const body = new THREE.Mesh(bodyGeometry, lit(PALETTE.car, { roughness: 0.45, metalness: 0.15 }));
  group.add(body);
  group.add(contactShadow(2.9, 1.6, 0.65));

  // Windows: a smaller version of the cabin, a touch wider so it shows on both sides.
  const glassShape = new THREE.Shape();
  glassShape.moveTo(0.38, 0.68);
  glassShape.quadraticCurveTo(0.2, 0.96, -0.1, 0.97);
  glassShape.lineTo(-0.68, 0.96);
  glassShape.quadraticCurveTo(-0.93, 0.94, -1.0, 0.72);
  glassShape.lineTo(0.38, 0.68);
  const glassGeometry = new THREE.ExtrudeGeometry(glassShape, { depth: width + 0.14, bevelEnabled: false });
  glassGeometry.translate(0, 0, -(width + 0.14) / 2);
  const glass = new THREE.Mesh(glassGeometry, lit(PALETTE.glass, { roughness: 0.15, metalness: 0.4 }));
  group.add(glass);

  // Bumpers.
  const trim = lit(PALETTE.carTrim);
  for (const x of [-1.16, 1.19]) {
    const bumper = box(0.08, 0.12, width + 0.12, trim);
    bumper.position.set(x, 0.26, 0);
    group.add(bumper);
  }

  // Wheels.
  const tyre = lit(PALETTE.tyre);
  const hub = lit(0xb9b4a6, { metalness: 0.5, roughness: 0.4 });
  for (const x of [-0.68, 0.7]) {
    for (const z of [-0.5, 0.5]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.16, 14), tyre);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.21, z * 1.02);
      group.add(wheel);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.17, 10), hub);
      cap.rotation.x = Math.PI / 2;
      cap.position.copy(wheel.position);
      group.add(cap);
    }
  }

  // Headlights (front = +X) with soft glow sprites, and tail lights.
  const glowMap = glowTexture();
  for (const z of [-0.32, 0.32]) {
    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), new THREE.MeshBasicMaterial({ color: 0xfff1c9 }));
    lamp.rotation.y = Math.PI / 2;
    lamp.position.set(1.2, 0.46, z);
    group.add(lamp);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowMap, color: 0xffe2a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })
    );
    halo.scale.setScalar(0.7);
    halo.position.set(1.28, 0.46, z);
    group.add(halo);
    const tail = box(0.03, 0.08, 0.14, new THREE.MeshBasicMaterial({ color: 0xc0392b }));
    tail.position.set(-1.19, 0.55, z * 1.25);
    group.add(tail);
  }
  // Headlight pool on the ground ahead of the car.
  const beam = new THREE.SpotLight(0xffe7b0, 6, 7, 0.55, 0.6, 1.2);
  beam.position.set(1.2, 0.5, 0);
  beam.target.position.set(4, 0, 0);
  group.add(beam, beam.target);

  return group;
}

// ── Placement ────────────────────────────────────────────────────────────────

/** Height of the first solid surface below (x, z), ignoring foliage and power lines. */
function groundAt(model, x, z) {
  const solids = [];
  model.traverse((o) => {
    if (o.isMesh && !o.material.transparent && !/Powerlines|Redwood_|BTree/.test(o.name)) solids.push(o);
  });
  const ray = new THREE.Raycaster(new THREE.Vector3(x, 40, z), new THREE.Vector3(0, -1, 0));
  return ray.intersectObjects(solids, false)[0]?.point.y ?? 0.8;
}

export function addProps({ scene, model, camera }) {
  // Moonlight for the lit props, from roughly where the moon sits, plus a cool fill.
  const moon = new THREE.DirectionalLight(0xc8d8ff, 0.9);
  moon.position.set(-20, 30, 10);
  scene.add(moon, new THREE.AmbientLight(0x5a6f80, 0.35));

  const screens = { tablet: tabletScreen() };
  const leds = ledStrip();

  const workstation = buildWorkstation(leds);
  const desk = workstation.group;
  desk.position.set(DESK_SPOT.x, groundAt(model, DESK_SPOT.x, DESK_SPOT.z), DESK_SPOT.z);
  desk.rotation.y = DESK_SPOT.yaw;
  scene.add(desk);
  desk.updateMatrixWorld(true);

  const homelab = buildHomelab(leds);
  const labSpot = desk.localToWorld(new THREE.Vector3(HOMELAB_OFFSET.x, 0, HOMELAB_OFFSET.z));
  homelab.position.set(labSpot.x, groundAt(model, labSpot.x, labSpot.z), labSpot.z);
  homelab.rotation.y = DESK_SPOT.yaw + HOMELAB_OFFSET.yaw;
  scene.add(homelab);

  const whiteboard = buildWhiteboard();
  whiteboard.position.set(WHITEBOARD_SPOT.x, groundAt(model, WHITEBOARD_SPOT.x, WHITEBOARD_SPOT.z), WHITEBOARD_SPOT.z);
  whiteboard.rotation.y = WHITEBOARD_SPOT.yaw;
  scene.add(whiteboard);

  const car = buildCar();
  car.position.set(CAR_SPOT.x, groundAt(model, CAR_SPOT.x, CAR_SPOT.z) - 0.02, CAR_SPOT.z);
  car.rotation.y = CAR_SPOT.yaw;
  car.scale.setScalar(0.78);
  scene.add(car);

  const tablet = buildTablet(screens);
  const stump = model.getObjectByName(TABLET_STUMP);
  if (stump) {
    const box3 = new THREE.Box3().setFromObject(stump);
    const top = box3.getCenter(new THREE.Vector3());
    tablet.position.set(top.x, box3.max.y + 0.15, top.z);
    tablet.rotation.y = -Math.PI / 2; // face the open front of the clearing (−X)
    scene.add(tablet);
  }

  const studies = buildStudies();
  const studyStump = model.getObjectByName(STUDIES_STUMP);
  if (studyStump) {
    const box3 = new THREE.Box3().setFromObject(studyStump);
    const top = box3.getCenter(new THREE.Vector3());
    studies.position.set(top.x, box3.max.y - 0.01, top.z);
    studies.rotation.y = -Math.PI / 2;
    scene.add(studies);
  }

  scene.updateMatrixWorld(true);
  const updateLeds = leds.build(scene);
  const deskPos = desk.getWorldPosition(new THREE.Vector3());
  const tabletPos = tablet.getWorldPosition(new THREE.Vector3());

  let lastDraw = -1;
  return {
    update(t) {
      // Screens redraw ~12 times a second, and only while the camera is near enough to read them.
      const redraw = t - lastDraw > 0.08;
      if (redraw) lastDraw = t;
      if (redraw && camera.position.distanceTo(tabletPos) < SCREEN_READ_DISTANCE) screens.tablet.redraw(t);
      workstation.update(t, redraw && camera.position.distanceTo(deskPos) < SCREEN_READ_DISTANCE);
      updateLeds(t);
    },
  };
}
