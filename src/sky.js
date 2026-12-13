import * as THREE from 'three';

/**
 * Night sky for the tour: a gradient dome, twinkling stars, a moon that climbs as the visitor
 * scrolls, clouds drifting across it, and the odd shooting star. Moonlight is faked by grading
 * the (unlit) model materials from dusk to a cool moonlit tone, dimmed while a cloud covers the moon.
 *
 * Everything sky-side is parented to a group that follows the camera, so it reads as infinitely far.
 */

const SKY_TOP = 0x0b1621;
const SKY_HORIZON = 0x2b3d33; // matches the scene fog
const SKY_BOTTOM = 0x16211c;

const DUSK_TINT = new THREE.Color(1.0, 0.97, 0.93);
const NIGHT_TINT = new THREE.Color(0.8, 0.87, 1.0);

const STAR_COUNT = 500;
const CLOUD_COUNT = 4;
const MOON_DISTANCE = 250;
const MOON_SIZE = 16;

function canvasTexture(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Pale disc with soft maria, drawn once. */
function moonTexture() {
  return canvasTexture(256, (ctx, s) => {
    const r = s * 0.42;
    const disc = ctx.createRadialGradient(s * 0.45, s * 0.45, r * 0.1, s / 2, s / 2, r);
    disc.addColorStop(0, '#fffdf3');
    disc.addColorStop(0.85, '#efe9d6');
    disc.addColorStop(1, '#d9d2bb');
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, r, 0, Math.PI * 2);
    ctx.fill();

    // Maria: a few large, soft grey patches clipped to the disc.
    ctx.save();
    ctx.clip();
    [
      [0.38, 0.4, 0.13],
      [0.56, 0.34, 0.09],
      [0.6, 0.58, 0.12],
      [0.42, 0.62, 0.07],
    ].forEach(([x, y, rr]) => {
      const g = ctx.createRadialGradient(x * s, y * s, 0, x * s, y * s, rr * s);
      g.addColorStop(0, 'rgba(150, 145, 128, 0.35)');
      g.addColorStop(1, 'rgba(150, 145, 128, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    });
    ctx.restore();

    // Soft edge so the disc doesn't look cut out.
    const edge = ctx.createRadialGradient(s / 2, s / 2, r * 0.96, s / 2, s / 2, r * 1.04);
    edge.addColorStop(0, 'rgba(0,0,0,0)');
    edge.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, s, s);
  });
}

function glowTexture() {
  return canvasTexture(128, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
}

/** A wispy cloud made of overlapping soft blobs, wider than tall. */
function cloudTexture() {
  return canvasTexture(256, (ctx, s) => {
    ctx.translate(0, s * 0.25);
    ctx.scale(1, 0.5);
    for (let i = 0; i < 14; i++) {
      const x = s * (0.18 + Math.random() * 0.64);
      const y = s * (0.35 + Math.random() * 0.3);
      const r = s * (0.08 + Math.random() * 0.14);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    }
  });
}

function addDome(group) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(SKY_TOP) },
      uHorizon: { value: new THREE.Color(SKY_HORIZON) },
      uBottom: { value: new THREE.Color(SKY_BOTTOM) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize( position );
        gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform vec3 uBottom;
      varying vec3 vDir;
      void main() {
        float h = vDir.y;
        vec3 color = h > 0.0
          ? mix( uHorizon, uTop, smoothstep( 0.0, 0.55, h ) )
          : mix( uHorizon, uBottom, smoothstep( 0.0, 0.4, -h ) );
        gl_FragColor = vec4( color, 1.0 );
        #include <colorspace_fragment>
      }
    `,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), material);
  dome.renderOrder = -2;
  group.add(dome);
}

function addStars(group, time, fade, count) {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    // Mostly above the horizon, thinning out towards it.
    v.set(Math.random() * 2 - 1, Math.pow(Math.random(), 0.6) * 1.1 - 0.1, Math.random() * 2 - 1)
      .normalize()
      .multiplyScalar(280);
    v.toArray(positions, i * 3);
    seeds[i] = Math.random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: { uTime: time, uFade: fade, uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) } },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      uniform float uFade;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vAlpha = uFade * ( 0.35 + 0.65 * ( 0.5 + 0.5 * sin( uTime * ( 0.6 + aSeed * 2.4 ) + aSeed * 50.0 ) ) );
        vAlpha *= smoothstep( -0.05, 0.25, normalize( position ).y );
        gl_PointSize = ( 1.0 + aSeed * aSeed * 2.5 ) * uPixelRatio;
        gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      void main() {
        float d = length( gl_PointCoord - 0.5 );
        gl_FragColor = vec4( vec3( 0.92, 0.95, 1.0 ), smoothstep( 0.5, 0.1, d ) * vAlpha );
        #include <colorspace_fragment>
      }
    `,
  });
  const stars = new THREE.Points(geometry, material);
  stars.renderOrder = -1;
  group.add(stars);
}

/** A thin streak with a bright head and a fading tail. */
function addShootingStar(group) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array([1, 1, 1, 1, 0.8, 0.9, 1, 0]), 4));
  const line = new THREE.Line(
    geometry,
    new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false })
  );
  line.visible = false;
  line.frustumCulled = false;
  line.renderOrder = -1;
  group.add(line);

  const start = new THREE.Vector3();
  const velocity = new THREE.Vector3();
  const head = new THREE.Vector3();
  const tail = new THREE.Vector3();
  let next = 6;
  let born = -1;
  const LIFE = 0.9;

  return (t, forward, up, right) => {
    if (born < 0 && t > next) {
      born = t;
      // Spawn in the upper part of the current view, heading down and sideways.
      start
        .copy(forward)
        .addScaledVector(right, (Math.random() - 0.5) * 0.9)
        .addScaledVector(up, 0.25 + Math.random() * 0.25)
        .normalize()
        .multiplyScalar(260);
      const side = Math.random() < 0.5 ? -1 : 1;
      velocity.copy(right).multiplyScalar(side * 70).addScaledVector(up, -35);
    }
    if (born < 0) return;

    const age = t - born;
    if (age > LIFE) {
      born = -1;
      line.visible = false;
      next = t + 8 + Math.random() * 10;
      return;
    }
    head.copy(start).addScaledVector(velocity, age);
    tail.copy(head).addScaledVector(velocity, -Math.min(age, 0.25));
    const pos = geometry.attributes.position;
    pos.setXYZ(0, head.x, head.y, head.z);
    pos.setXYZ(1, tail.x, tail.y, tail.z);
    pos.needsUpdate = true;
    line.material.opacity = Math.sin((age / LIFE) * Math.PI);
    line.visible = true;
  };
}

export function addSky({ scene, camera, model, lowPower }) {
  const group = new THREE.Group();
  scene.add(group);
  scene.background = null;

  const time = { value: 0 };
  const fade = { value: 0 };
  addDome(group);
  addStars(group, time, fade, lowPower ? 300 : STAR_COUNT);
  const updateShootingStar = addShootingStar(group);

  // Moon: disc + additive halo.
  const glow = glowTexture();
  const moon = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: moonTexture(), transparent: true, depthWrite: false, fog: false })
  );
  moon.scale.setScalar(MOON_SIZE);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glow,
      color: 0xcfe0ff,
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
    })
  );
  halo.scale.setScalar(MOON_SIZE * 5);
  group.add(halo, moon);

  // Clouds drift across the moon, slightly in front of it so they draw over the disc.
  const cloudMap = cloudTexture();
  const clouds = Array.from({ length: CLOUD_COUNT }, (_, i) => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: cloudMap, color: 0x2c3a44, transparent: true, depthWrite: false, fog: false })
    );
    sprite.scale.set(MOON_SIZE * (3.2 + i * 0.5), MOON_SIZE * 1.6, 1);
    group.add(sprite);
    return { sprite, offset: i / CLOUD_COUNT, lane: (i % 2 ? 1 : -1) * (0.15 + i * 0.12), speed: 0.012 + i * 0.003 };
  });

  // Moonlight grade on the model's unlit materials.
  const materials = new Map();
  model.traverse((obj) => {
    if (obj.isMesh && !materials.has(obj.material)) materials.set(obj.material, obj.material.color.clone());
  });
  const tint = new THREE.Color();

  const forward = new THREE.Vector3();
  const up = new THREE.Vector3();
  const right = new THREE.Vector3();
  const moonDir = new THREE.Vector3();
  const moonTarget = new THREE.Vector3();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  let first = true;

  return {
    update(t, tour) {
      time.value = t;
      group.position.copy(camera.position);

      // Place the moon up and to the right of the view, climbing as the tour goes on. It eases
      // after camera turns instead of being locked to the screen, so it still feels far away.
      camera.getWorldDirection(forward);
      const yaw = Math.atan2(forward.x, forward.z);
      const pitch = Math.asin(THREE.MathUtils.clamp(forward.y, -1, 1));
      const vfov = THREE.MathUtils.degToRad(camera.fov);
      const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
      // Euler X tips +Z downward for positive angles, so negate to raise the moon.
      euler.set(-(pitch + vfov * (0.22 + 0.1 * tour)), yaw - hfov * 0.26, 0);
      moonTarget.set(0, 0, 1).applyEuler(euler);
      moonDir.lerp(moonTarget, first ? 1 : 0.025).normalize();
      first = false;

      moon.position.copy(moonDir).multiplyScalar(MOON_DISTANCE);
      halo.position.copy(moon.position);

      // Basis on the sky plane around the moon, for clouds and shooting stars.
      right.crossVectors(moonDir, camera.up).normalize();
      up.crossVectors(right, moonDir).normalize();

      let cover = 0;
      for (const cloud of clouds) {
        const x = (((t * cloud.speed + cloud.offset) % 1) - 0.5) * 2.6; // in moon-widths × ~30
        const y = cloud.lane;
        cloud.sprite.position
          .copy(moonDir)
          .multiplyScalar(MOON_DISTANCE - 10)
          .addScaledVector(right, x * MOON_SIZE * 3)
          .addScaledVector(up, y * MOON_SIZE * 2);
        const reach = Math.hypot(x * 3 / 1.6, y * 2);
        cloud.sprite.material.opacity = 0.75 * Math.min(1, (1.3 - Math.abs(x)) * 3);
        cover = Math.max(cover, THREE.MathUtils.smoothstep(1.2, 0.2, reach) * cloud.sprite.material.opacity);
      }

      // Halo breathes slowly and dims under cloud; moon and stars fade in during the intro fly-in.
      fade.value = THREE.MathUtils.smoothstep(t, 0.4, 2.8);
      halo.material.opacity = (0.55 + Math.sin(t * 0.5) * 0.05) * (1 - 0.6 * cover) * fade.value;
      moon.material.opacity = (1 - 0.35 * cover) * fade.value;

      // Grade: warm dusk at the first stop, cool moonlight by the last, a touch darker under cloud.
      tint.copy(DUSK_TINT).lerp(NIGHT_TINT, tour).multiplyScalar(1 - 0.12 * cover);
      for (const [material, base] of materials) material.color.copy(base).multiply(tint);

      updateShootingStar(t, forward, camera.up, right.crossVectors(forward, camera.up).normalize());
    },
  };
}
