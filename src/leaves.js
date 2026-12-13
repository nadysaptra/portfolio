import * as THREE from 'three';

/**
 * Falling leaves: small orange and yellow leaves drifting down from the birch canopies,
 * swaying side to side and tumbling as they fall, then starting over from the top.
 */

const BIRCH_NODES = ['BTree', 'BTree001', 'BTree002'];
const COLORS = [0xe0702e, 0xf0a640, 0xd9542b, 0xe8c25a];
const SIZE = 0.16;
// Leaves closer to the camera than NEAR_HIDE vanish; full size from NEAR_FULL.
const NEAR_HIDE = 1.4;
const NEAR_FULL = 3.2;

function leafTexture() {
  const s = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(s / 2, 4);
  ctx.bezierCurveTo(s * 0.95, s * 0.3, s * 0.8, s * 0.8, s / 2, s - 4);
  ctx.bezierCurveTo(s * 0.2, s * 0.8, s * 0.05, s * 0.3, s / 2, 4);
  ctx.fill();
  // Midrib, slightly darker so the tint shows a vein.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(s / 2, 6);
  ctx.lineTo(s / 2, s - 6);
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function addLeaves({ scene, camera, model, groundY, lowPower }) {
  const count = lowPower ? 18 : 36;

  // Spawn boxes: the upper half of each birch.
  const sources = BIRCH_NODES.map((name) => model.getObjectByName(name))
    .filter(Boolean)
    .map((node) => {
      const box = new THREE.Box3().setFromObject(node);
      box.min.y = THREE.MathUtils.lerp(box.min.y, box.max.y, 0.5);
      box.expandByVector(new THREE.Vector3(0.8, 0, 0.8));
      return box;
    });
  if (!sources.length) return { update() {} };

  const mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(SIZE, SIZE),
    new THREE.MeshBasicMaterial({ map: leafTexture(), side: THREE.DoubleSide, alphaTest: 0.5 }),
    count
  );
  mesh.frustumCulled = false;
  scene.add(mesh);

  const color = new THREE.Color();
  const leaves = Array.from({ length: count }, (_, i) => {
    mesh.setColorAt(i, color.setHex(COLORS[i % COLORS.length]));
    const box = sources[i % sources.length];
    return {
      box,
      start: new THREE.Vector3(),
      fallTime: 7 + Math.random() * 6,
      offset: Math.random(),
      sway: 0.3 + Math.random() * 0.5,
      spin: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(3),
      cycle: -1,
    };
  });
  mesh.instanceColor.needsUpdate = true;

  const dummy = new THREE.Object3D();

  return {
    update(t) {
      for (let i = 0; i < count; i++) {
        const leaf = leaves[i];
        const phase = t / leaf.fallTime + leaf.offset;
        const cycle = Math.floor(phase);
        const life = phase - cycle;

        // New random start point each time the leaf loops back to the top.
        if (cycle !== leaf.cycle) {
          leaf.cycle = cycle;
          const { min, max } = leaf.box;
          leaf.start.set(
            THREE.MathUtils.lerp(min.x, max.x, Math.random()),
            THREE.MathUtils.lerp(min.y, max.y, Math.random()),
            THREE.MathUtils.lerp(min.z, max.z, Math.random())
          );
        }

        const drop = leaf.start.y - groundY - 0.05;
        const swing = Math.sin(t * 1.6 + i) * leaf.sway;
        dummy.position.set(
          leaf.start.x + swing + life * 1.2,
          leaf.start.y - drop * life,
          leaf.start.z + Math.cos(t * 1.3 + i) * leaf.sway * 0.6
        );
        // Tumble while falling; lie still on the ground for the last moment before looping.
        const tumble = life < 0.95 ? t : leaf.fallTime * (cycle + 0.95 - leaf.offset);
        dummy.rotation.set(tumble * leaf.spin.x, tumble * leaf.spin.y, tumble * leaf.spin.z + swing);
        // Fade in by growing from nothing at the top, shrink away at the end, and never fill the
        // lens: leaves passing close to the camera shrink out of the way.
        const nearLens = THREE.MathUtils.smoothstep(dummy.position.distanceTo(camera.position), NEAR_HIDE, NEAR_FULL);
        dummy.scale.setScalar(Math.min(1, life * 12, (1 - life) * 25) * nearLens);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
