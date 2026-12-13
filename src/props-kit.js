import * as THREE from 'three';

/** Shared building blocks for the code-built props (props.js, workstation.js). */

export const PALETTE = {
  wood: 0x8a5a3b,
  woodDark: 0x5e3b27,
  metal: 0x3a4148,
  device: 0x22272d,
  car: 0xa8873f,
  carTrim: 0x2b2f33,
  glass: 0x1b2a33,
  tyre: 0x1a1a1a,
};

export const lit = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, flatShading: true, ...extra });

export function box(w, h, d, material) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
}

/** A canvas-backed texture with a redraw(t) hook, for animated screens. */
export function screen(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const redraw = (t) => {
    draw(ctx, width, height, t);
    texture.needsUpdate = true;
  };
  redraw(0);
  return { texture, redraw };
}

// Screens sit a little below full white so they glow without blowing out in the night scene.
export const screenMaterial = (texture) => new THREE.MeshBasicMaterial({ map: texture, color: 0xc8c8c8, toneMapped: false });

export function glowTexture() {
  const s = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Soft contact shadow: a dark radial blur laid flat on the ground, so props look planted
 * rather than floating (the scene has no real shadow maps).
 */
let shadowTexture = null;
export function contactShadow(width, depth, opacity = 0.55) {
  if (!shadowTexture) {
    const s = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = s;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.6)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    shadowTexture = new THREE.CanvasTexture(canvas);
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      color: 0x000000,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  mesh.renderOrder = 1;
  return mesh;
}
