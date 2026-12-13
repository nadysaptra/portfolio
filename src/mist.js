import * as THREE from 'three';

/**
 * Low ground mist: a few stacked horizontal layers of soft, slowly drifting noise over the
 * clearing, moonlit blue-grey and fading out towards the island's edge.
 */

const LAYERS = [
  { height: 0.25, opacity: 0.22, scale: 1.0, speed: [0.012, 0.006] },
  { height: 0.7, opacity: 0.16, scale: 1.4, speed: [-0.008, 0.01] },
  { height: 1.3, opacity: 0.1, scale: 1.9, speed: [0.006, -0.009] },
];

/** Tileable cloudy noise from overlapping soft blobs, drawn wrapped so it repeats seamlessly. */
function noiseTexture() {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d');
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * s;
    const y = Math.random() * s;
    const r = s * (0.06 + Math.random() * 0.16);
    for (const dx of [-s, 0, s]) {
      for (const dy of [-s, 0, s]) {
        const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        g.addColorStop(0, 'rgba(255,255,255,0.35)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export function addMist({ scene, center, radius, groundY }) {
  const map = noiseTexture();
  const time = { value: 0 };

  const layers = LAYERS.map((layer) => {
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: true,
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        uMap: { value: map },
        uTime: time,
        uOpacity: { value: layer.opacity },
        uScale: { value: layer.scale },
        uSpeed: { value: new THREE.Vector2(...layer.speed) },
        uColor: { value: new THREE.Color(0xb9c8d6) },
      },
      vertexShader: /* glsl */ `
        #include <fog_pars_vertex>
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }
      `,
      fragmentShader: /* glsl */ `
        #include <fog_pars_fragment>
        uniform sampler2D uMap;
        uniform float uTime;
        uniform float uOpacity;
        uniform float uScale;
        uniform vec2 uSpeed;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          // Two noise samples drifting in different directions, so the mist churns rather than slides.
          float a = texture2D( uMap, vUv * uScale + uSpeed * uTime ).r;
          float b = texture2D( uMap, vUv * uScale * 1.7 - uSpeed.yx * uTime * 1.3 ).r;
          float n = smoothstep( 0.1, 0.9, a * 0.6 + b * 0.6 );
          // Fade out towards the edge of the disc.
          float edge = 1.0 - smoothstep( 0.25, 0.5, length( vUv - 0.5 ) );
          gl_FragColor = vec4( uColor, n * edge * uOpacity );
          #include <colorspace_fragment>
          #include <fog_fragment>
        }
      `,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 1.6, radius * 1.6), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(center.x, groundY + layer.height, center.z);
    mesh.renderOrder = 2;
    scene.add(mesh);
    return mesh;
  });

  return {
    update(t, tour) {
      time.value = t;
      // The mist thickens a little as the night goes on.
      layers.forEach((mesh, i) => {
        mesh.material.uniforms.uOpacity.value = LAYERS[i].opacity * (0.75 + 0.45 * tour);
      });
    },
  };
}
