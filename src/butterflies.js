import * as THREE from 'three';

/**
 * Procedural butterflies: two textured wing planes hinged on a thin body, flapping in bursts and
 * gliding in between. Each loops lazily around its own spot in the clearing, now and then lands on
 * a fence, stump or log to rest, and scatters when the pointer comes close.
 */

const COUNT = 8;
const WING_SPAN = 0.5;

// Wing palettes: [base, edge, spots].
const PALETTES = [
  ['#e8873a', '#2a1c14', '#f6e7c8'], // monarch orange
  ['#6fb3ee', '#132233', '#e6f2ff'], // morpho blue
  ['#efe3a0', '#5a4a2a', '#ffffff'], // pale yellow
];

/** One right-hand wing, body edge on the left: forewing above, hindwing below. */
function wingTexture([base, edge, spots]) {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d');

  const fore = new Path2D();
  fore.moveTo(4, 62);
  fore.bezierCurveTo(30, 10, 95, 2, 122, 14);
  fore.bezierCurveTo(118, 40, 90, 60, 4, 66);
  const hind = new Path2D();
  hind.moveTo(4, 64);
  hind.bezierCurveTo(60, 66, 100, 80, 92, 104);
  hind.bezierCurveTo(78, 124, 30, 118, 4, 72);

  const fill = ctx.createLinearGradient(0, 0, s, 0);
  fill.addColorStop(0, edge);
  fill.addColorStop(0.18, base);
  fill.addColorStop(1, base);
  ctx.fillStyle = fill;
  ctx.fill(fore);
  ctx.fill(hind);

  ctx.lineWidth = 6;
  ctx.strokeStyle = edge;
  ctx.stroke(fore);
  ctx.stroke(hind);

  ctx.fillStyle = spots;
  [
    [108, 18, 3],
    [98, 24, 2.5],
    [112, 28, 2],
    [80, 100, 2.5],
    [70, 108, 2],
  ].forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeButterfly(materials, bodyMaterial, palette) {
  const group = new THREE.Group();

  // Wing lies flat in the XZ plane with its hinge on the body (x = 0); +Z is forward.
  const wingGeometry = new THREE.PlaneGeometry(WING_SPAN / 2, WING_SPAN / 2);
  wingGeometry.rotateX(Math.PI / 2);
  wingGeometry.translate(WING_SPAN / 4, 0, 0);

  const right = new THREE.Mesh(wingGeometry, materials[palette]);
  const left = new THREE.Mesh(wingGeometry, materials[palette]);
  left.scale.x = -1;

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.13, 2, 6), bodyMaterial);
  body.rotation.x = Math.PI / 2;

  group.add(right, left, body);
  return { group, right, left };
}

/** Fences, stumps and logs where butterflies can land; points are found by raycasting onto them. */
const PERCH_NODES = [
  'FenceRight',
  'FenceLeft',
  'FenceRight003',
  'FenceRight015',
  'HouseFence',
  'Stump',
  'Stump001',
  // Stump002 holds the study books and Stump003 the tablet (props.js).
  'RedwoodChopped',
];
const LAND_SECONDS = 2.2;
const LEAVE_SECONDS = 1.6;
const SCARE_RADIUS = 0.9;
// Butterflies keep this far from the camera so they never fill the frame in close-ups.
const CAMERA_CLEARANCE = 2.4;

function findPerches(model) {
  const raycaster = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  const origin = new THREE.Vector3();
  const perches = [];
  for (const name of PERCH_NODES) {
    const node = model.getObjectByName(name);
    if (!node) continue;
    const box = new THREE.Box3().setFromObject(node);
    for (let i = 0; i < 4; i++) {
      origin.set(
        THREE.MathUtils.lerp(box.min.x, box.max.x, Math.random()),
        box.max.y + 1,
        THREE.MathUtils.lerp(box.min.z, box.max.z, Math.random())
      );
      raycaster.set(origin, down);
      const hit = raycaster.intersectObject(node, true)[0];
      if (hit) perches.push({ point: hit.point.clone().add(new THREE.Vector3(0, 0.03, 0)), taken: false });
    }
  }
  return perches;
}

const easeInOut = (x) => THREE.MathUtils.smootherstep(x, 0, 1);

export function addButterflies({ scene, camera, model, center, radius, groundY, lowPower, pointer }) {
  const materials = PALETTES.map(
    (palette) =>
      new THREE.MeshBasicMaterial({
        map: wingTexture(palette),
        side: THREE.DoubleSide,
        alphaTest: 0.4,
      })
  );
  const bodyMaterial = new THREE.MeshBasicMaterial({ color: 0x1d1712 });
  const perches = findPerches(model);

  const flock = Array.from({ length: lowPower ? 5 : COUNT }, (_, i) => {
    const b = makeButterfly(materials, bodyMaterial, i % PALETTES.length);
    // Homes favour the open front of the clearing (−X), where most camera stops look.
    const a = Math.PI * (0.6 + Math.random() * 0.9);
    const r = radius * (0.15 + Math.random() * 0.35);
    b.home = new THREE.Vector3(center.x + Math.sin(a) * r, groundY + 0.8 + Math.random() * 1.8, center.z + Math.cos(a) * r);
    b.rand = [Math.random(), Math.random(), Math.random(), Math.random()];
    b.next = new THREE.Vector3();
    b.from = new THREE.Vector3();
    b.flee = new THREE.Vector3();
    b.state = 'fly';
    b.since = 0;
    b.until = 3 + Math.random() * 8;
    b.perch = null;
    scene.add(b.group);
    return b;
  });

  /** Looping, figure-of-eight path around home, sampled at time t. */
  function pathAt(b, t, out) {
    const [r0, r1, r2, r3] = b.rand;
    const s = t * (0.35 + r0 * 0.25) + r1 * 20;
    return out.set(
      b.home.x + Math.sin(s) * (1.2 + r2) + Math.sin(s * 2.3) * 0.4,
      b.home.y + Math.sin(s * 1.7 + r3 * 6) * 0.45 + Math.sin(t * 9 + r0 * 6) * 0.04,
      b.home.z + Math.sin(s * 2) * (0.9 + r3) + Math.cos(s * 0.7) * 0.3
    );
  }

  function setState(b, state, t, until) {
    b.state = state;
    b.since = t;
    b.until = until;
    b.from.copy(b.group.position);
  }

  const target = new THREE.Vector3();
  const onRay = new THREE.Vector3();

  return {
    update(t, _tour, dt) {
      for (const b of flock) {
        const age = t - b.since;

        // Scatter away from the pointer.
        if (pointer.active && pointer.ray.distanceSqToPoint(b.group.position) < SCARE_RADIUS * SCARE_RADIUS) {
          pointer.ray.closestPointToPoint(b.group.position, onRay);
          b.flee.add(target.subVectors(b.group.position, onRay).setY(0.4).normalize().multiplyScalar(dt * 9));
          b.flee.clampLength(0, 2.5);
          if (b.state === 'rest' || b.state === 'land') {
            if (b.perch) b.perch.taken = false;
            setState(b, 'leave', t, LEAVE_SECONDS);
          }
        }
        // Steer away from the camera itself, too.
        const toCamera = b.group.position.distanceTo(camera.position);
        if (toCamera < CAMERA_CLEARANCE) {
          b.flee.add(target.subVectors(b.group.position, camera.position).setY(0.2).normalize().multiplyScalar(dt * 6));
          b.flee.clampLength(0, 3);
          if (b.state === 'rest' || b.state === 'land') {
            if (b.perch) b.perch.taken = false;
            setState(b, 'leave', t, LEAVE_SECONDS);
          }
        }
        b.flee.multiplyScalar(Math.exp(-1.5 * dt));

        if (b.state === 'fly') {
          pathAt(b, t, b.group.position).add(b.flee);
          pathAt(b, t + 0.08, b.next).add(b.flee);
          // Time to rest? Pick a free perch.
          if (age > b.until) {
            const free = perches.filter((p) => !p.taken);
            if (free.length && Math.random() < 0.65) {
              b.perch = free[Math.floor(Math.random() * free.length)];
              b.perch.taken = true;
              setState(b, 'land', t, LAND_SECONDS);
            } else {
              b.since = t;
              b.until = 4 + Math.random() * 6;
            }
          }
        } else if (b.state === 'land') {
          const e = easeInOut(Math.min(age / LAND_SECONDS, 1));
          b.group.position.lerpVectors(b.from, b.perch.point, e).y += Math.sin(Math.PI * e) * 0.5;
          const e2 = easeInOut(Math.min((age + 0.08) / LAND_SECONDS, 1));
          b.next.lerpVectors(b.from, b.perch.point, e2).y += Math.sin(Math.PI * e2) * 0.5;
          if (age >= LAND_SECONDS) setState(b, 'rest', t, 4 + Math.random() * 6);
        } else if (b.state === 'rest') {
          b.group.position.copy(b.perch.point);
          if (age > b.until) {
            b.perch.taken = false;
            setState(b, 'leave', t, LEAVE_SECONDS);
          }
        } else if (b.state === 'leave') {
          const e = easeInOut(Math.min(age / LEAVE_SECONDS, 1));
          pathAt(b, t, target).add(b.flee);
          b.group.position.lerpVectors(b.from, target, e).y += Math.sin(Math.PI * e) * 0.3;
          pathAt(b, t + 0.08, b.next).add(b.flee);
          if (age >= LEAVE_SECONDS) {
            b.perch = null;
            setState(b, 'fly', t, 6 + Math.random() * 8);
          }
        }

        if (b.state === 'rest') {
          // Stay level, facing the way it landed; wings fold up and open slowly.
          const open = 0.5 + 0.5 * Math.sin(age * 1.8 + b.rand[2] * 6);
          const fold = 0.3 + 1.1 * (1 - open);
          b.right.rotation.z = fold;
          b.left.rotation.z = -fold;
          continue;
        }

        // Face the direction of travel, levelled out as it settles onto a perch.
        if (b.state === 'land' && age > LAND_SECONDS * 0.8) b.next.y = b.group.position.y;
        if (b.next.distanceToSquared(b.group.position) > 1e-6) b.group.lookAt(b.next);

        // Flap in bursts, then glide with wings held half open; flap hard while fleeing or taking off.
        const burst = 0.5 + 0.5 * Math.sin(t * 0.9 + b.rand[0] * 10);
        const effort = Math.max(
          THREE.MathUtils.smoothstep(burst, 0.25, 0.6),
          b.state === 'fly' ? Math.min(1, b.flee.length()) : 1
        );
        const flap = 0.35 + Math.sin(t * (16 + b.rand[1] * 6)) * 0.9 * effort;
        b.right.rotation.z = flap;
        b.left.rotation.z = -flap;
      }
    },
  };
}
