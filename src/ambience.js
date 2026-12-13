import * as THREE from 'three';

/**
 * Ambient life for the Forest House scene: wind in the grass and foliage, chimney smoke,
 * fireflies, birds and the racoon. Call `addAmbience` once the model is in the scene,
 * then `update(seconds, tour, dt)` every frame (tour = 0 at the first stop, 1 at the last).
 */

// Wind per glTF material: `base` sways everything evenly, `height` adds sway per unit above ground.
const WIND = {
  GrassALPHA: { base: 0.035, height: 0 },
  TreeLeafs: { base: 0, height: 0.018 },
};
const CHIMNEY_NODE = 'Chimney';

const SMOKE_COUNT = 16;
const FIREFLY_COUNT = 70;
const BIRD_NODES = ['Bird', 'Bird001', 'Bird002'];
const BIRD_SCARE_DISTANCE = 5.5;
const BIRD_RETURN_DISTANCE = 8.5;
const RACOON_NODE = 'Racoon';

/** Soft round sprite texture drawn once on a canvas. */
function makeGlowTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Bend vertices in world space; foliage further from the ground moves more. */
function addWind(model, groundY, time) {
  const patched = new Set();
  model.traverse((obj) => {
    if (!obj.isMesh || patched.has(obj.material)) return;
    const wind = WIND[obj.material.name];
    if (!wind) return;
    patched.add(obj.material);

    obj.material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = time;
      shader.uniforms.uGroundY = { value: groundY };
      shader.uniforms.uSwayBase = { value: wind.base };
      shader.uniforms.uSwayHeight = { value: wind.height };
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uTime;
          uniform float uGroundY;
          uniform float uSwayBase;
          uniform float uSwayHeight;`
        )
        .replace(
          '#include <project_vertex>',
          `vec4 swayWorld = modelMatrix * vec4( transformed, 1.0 );
          float swayH = max( swayWorld.y - uGroundY, 0.0 );
          float swayK = uSwayBase + uSwayHeight * swayH;
          float swayPhase = uTime * 1.3 + swayWorld.x * 0.35 + swayWorld.z * 0.25;
          swayWorld.x += ( sin( swayPhase ) + 0.4 * sin( swayPhase * 2.3 ) ) * swayK;
          swayWorld.z += cos( swayPhase * 0.8 ) * swayK * 0.6;
          vec4 mvPosition = viewMatrix * swayWorld;
          gl_Position = projectionMatrix * mvPosition;`
        );
    };
    obj.material.needsUpdate = true;
  });
}

/** A loop of soft sprites rising and spreading from the chimney top. */
function addSmoke(scene, model, texture) {
  const chimney = model.getObjectByName(CHIMNEY_NODE);
  if (!chimney) return () => {};
  const box = new THREE.Box3().setFromObject(chimney);
  const origin = box.getCenter(new THREE.Vector3());
  origin.y = box.max.y;

  const puffs = Array.from({ length: SMOKE_COUNT }, () => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: texture, color: 0xe9e4d8, transparent: true, depthWrite: false })
    );
    // The chimney sits under the redwood canopy. Foliage doesn't write depth, so drawing smoke after
    // it lets the plume drift through the leaves while the trunk and house still hide it.
    sprite.renderOrder = 1;
    scene.add(sprite);
    return sprite;
  });

  return (t) => {
    puffs.forEach((sprite, i) => {
      const life = (t * 0.1 + i / SMOKE_COUNT) % 1;
      sprite.position.set(
        origin.x + life * 0.9 + Math.sin(t * 0.6 + i) * 0.3 * life,
        origin.y + 0.15 + life * 2.6,
        origin.z + life * 0.3
      );
      sprite.scale.setScalar(0.35 + life * 1.6);
      // Fade in fast at the chimney mouth, then thin out as the puff rises.
      sprite.material.opacity = THREE.MathUtils.smoothstep(life, 0, 0.12) * (1 - life) * 0.7;
    });
  };
}

/**
 * Fireflies: most hover low over the grass, a few drift up into the trees. Each one glows dimly
 * and flashes on its own rhythm (a quick rise, a slower fade), the way real fireflies signal.
 * More of them wake up as the tour moves deeper into the night.
 */
function addFireflies(scene, center, radius, groundY, uniforms, count) {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const low = i < count * 0.65;
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * radius * (low ? 0.55 : 0.4);
    positions[i * 3] = center.x + Math.cos(a) * r;
    positions[i * 3 + 1] = groundY + (low ? 0.3 + Math.random() * 1.6 : 2 + Math.random() * 5);
    positions[i * 3 + 2] = center.z + Math.sin(a) * r;
    seeds[i] = i / count;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      ...uniforms,
      uSize: { value: 150 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uColor: { value: new THREE.Color(0xd8f06a) },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      uniform float uNight;
      uniform float uSize;
      uniform float uPixelRatio;
      uniform vec3 uPointer;
      uniform float uAttract;
      varying float vAlpha;
      varying float vFlash;

      float hash( float n ) { return fract( sin( n * 91.345 ) * 47453.5453 ); }

      void main() {
        vec3 p = position;
        float r1 = hash( aSeed );
        float r2 = hash( aSeed + 1.7 );
        float t = uTime * ( 0.25 + r1 * 0.3 ) + aSeed * 40.0;
        // Lazy, looping wander plus a slow vertical bob.
        p.x += sin( t * 1.3 ) * 0.7 + sin( t * 0.37 ) * 0.5;
        p.z += cos( t * 1.1 ) * 0.7 + cos( t * 0.29 ) * 0.5;
        p.y += sin( t * 0.8 + r2 * 6.28 ) * 0.35;

        // Curious about the pointer: nearby fireflies drift towards it and circle it loosely.
        vec3 toPointer = uPointer - p;
        float pull = uAttract * smoothstep( 4.0, 0.6, length( toPointer ) );
        p += toPointer * pull * 0.6;
        p += vec3( sin( uTime * 2.2 + aSeed * 30.0 ), 0.4 * cos( uTime * 1.7 + aSeed * 20.0 ), cos( uTime * 2.2 + aSeed * 30.0 ) ) * pull * 0.5;

        // Flash cycle: quick rise, slow fade, then a dark gap.
        float cycle = fract( uTime * ( 0.12 + r2 * 0.18 ) + r1 );
        vFlash = smoothstep( 0.0, 0.06, cycle ) * ( 1.0 - smoothstep( 0.06, 0.4, cycle ) );

        // Only a share of fireflies are awake at dusk; all of them by the end of the tour.
        float awake = step( r1, 0.45 + 0.55 * uNight );
        vAlpha = awake * ( 0.12 + 0.88 * vFlash );

        vec4 mvPosition = modelViewMatrix * vec4( p, 1.0 );
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = min( uSize * ( 0.6 + 0.6 * vFlash ) * uPixelRatio / -mvPosition.z, 48.0 * uPixelRatio );
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vAlpha;
      varying float vFlash;
      void main() {
        float d = length( gl_PointCoord - 0.5 );
        float halo = smoothstep( 0.5, 0.0, d );
        float core = smoothstep( 0.14, 0.0, d );
        vec3 color = mix( uColor, vec3( 1.0, 1.0, 0.85 ), core * vFlash );
        gl_FragColor = vec4( color, ( halo * halo * 0.8 + core ) * vAlpha );
        #include <colorspace_fragment>
      }
    `,
  });

  scene.add(new THREE.Points(geometry, material));
}

/**
 * The model's three birds: an occasional head-turn and a small hop, and they fly off when the
 * camera comes close, returning once it has moved away. They sit inside the Sketchfab root's
 * rotated space, so world-space moves are converted into each bird's parent space.
 */
function addBirds(model, camera) {
  const birds = BIRD_NODES.map((name) => model.getObjectByName(name))
    .filter(Boolean)
    .map((bird) => {
      const parentQuat = bird.parent.getWorldQuaternion(new THREE.Quaternion());
      const upLocal = new THREE.Vector3(0, 1, 0).applyQuaternion(parentQuat.invert()).normalize();
      const worldPos = bird.getWorldPosition(new THREE.Vector3());
      const hop = bird.parent
        .worldToLocal(worldPos.clone().add(new THREE.Vector3(0, 0.12, 0)))
        .sub(bird.parent.worldToLocal(worldPos.clone()));
      return {
        bird,
        upLocal,
        hop,
        worldPos,
        away: new THREE.Vector3(1, 0, 0),
        flight: 0,
        basePosition: bird.position.clone(),
        baseQuaternion: bird.quaternion.clone(),
      };
    });
  const turn = new THREE.Quaternion();
  const world = new THREE.Vector3();

  return (t, dt) => {
    birds.forEach((b, i) => {
      const { bird, upLocal, hop, basePosition, baseQuaternion } = b;

      // Take off when the camera gets close; come back once it's well away.
      const near = camera.position.distanceTo(b.worldPos);
      if (b.flight === 0 && near < BIRD_SCARE_DISTANCE) {
        b.away.subVectors(b.worldPos, camera.position).setY(0).normalize();
      }
      const leaving = near < BIRD_SCARE_DISTANCE || (b.flight > 0 && near < BIRD_RETURN_DISTANCE);
      b.flight = THREE.MathUtils.clamp(b.flight + (leaving ? 0.5 : -0.35) * dt, 0, 1);

      if (b.flight > 0) {
        // Accelerate away and up, wings "beating" as a quick bob.
        const e = b.flight * b.flight;
        world
          .copy(b.worldPos)
          .addScaledVector(b.away, e * 16)
          .add(new THREE.Vector3(0, e * 7 + Math.sin(t * 22 + i) * 0.06 * Math.min(1, b.flight * 8), 0));
        bird.position.copy(bird.parent.worldToLocal(world));
        bird.visible = b.flight < 0.97;
        return;
      }
      bird.visible = true;

      // Glance left and right, holding each pose for a moment.
      const yaw = Math.tanh(Math.sin(t * 0.45 + i * 2.1) * 5) * 0.6;
      turn.setFromAxisAngle(upLocal, yaw);
      bird.quaternion.copy(baseQuaternion).premultiply(turn);
      // A quick double hop every few seconds.
      const h = Math.pow(Math.max(0, Math.sin(t * 2.2 + i * 1.3)), 12) * (Math.sin(t * 0.31 + i) > 0.6 ? 1 : 0);
      bird.position.copy(basePosition).addScaledVector(hop, h);
    });
  };
}

/** The racoon breathes and slowly looks around. */
function addRacoon(model) {
  const racoon = model.getObjectByName(RACOON_NODE);
  if (!racoon) return () => {};
  // Find which of the racoon's own axes points up in the world, to breathe along it.
  const worldQuat = racoon.getWorldQuaternion(new THREE.Quaternion());
  const upOwn = new THREE.Vector3(0, 1, 0).applyQuaternion(worldQuat.invert());
  const axis = ['x', 'y', 'z'].reduce((a, b) => (Math.abs(upOwn[b]) > Math.abs(upOwn[a]) ? b : a));
  const parentQuat = racoon.parent.getWorldQuaternion(new THREE.Quaternion());
  const upLocal = new THREE.Vector3(0, 1, 0).applyQuaternion(parentQuat.invert()).normalize();
  const baseScale = racoon.scale.clone();
  const baseQuaternion = racoon.quaternion.clone();
  const turn = new THREE.Quaternion();

  return (t) => {
    racoon.scale.copy(baseScale);
    racoon.scale[axis] *= 1 + Math.sin(t * 2.4) * 0.025;
    // Slow look-around with a pause at each side, plus a quick curious tilt now and then.
    const look = Math.tanh(Math.sin(t * 0.3) * 3) * 0.35 + Math.pow(Math.max(0, Math.sin(t * 0.9)), 20) * 0.15;
    turn.setFromAxisAngle(upLocal, look);
    racoon.quaternion.copy(baseQuaternion).premultiply(turn);
  };
}

export function addAmbience({ scene, camera, model, center, radius, groundY, lowPower, pointer, capture }) {
  const uniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uPointer: { value: new THREE.Vector3() },
    uAttract: { value: 0 },
  };
  const glow = makeGlowTexture();

  addWind(model, groundY, uniforms.uTime);
  addFireflies(scene, center, radius, groundY, uniforms, lowPower ? 40 : FIREFLY_COUNT);
  // In a still image the smoke reads as a second moon, so capture mode leaves it out.
  const updateSmoke = capture ? () => {} : addSmoke(scene, model, glow);
  const updateBirds = addBirds(model, camera);
  const updateRacoon = addRacoon(model);
  // Fireflies are drawn to the point on the pointer ray nearest the middle of the clearing.
  const clearing = center.clone().setY(groundY + 1.5);

  return {
    update(t, tour, dt) {
      uniforms.uTime.value = t;
      uniforms.uNight.value = tour;
      pointer.ray.closestPointToPoint(clearing, uniforms.uPointer.value);
      uniforms.uAttract.value += ((pointer.active ? 1 : 0) - uniforms.uAttract.value) * (1 - Math.exp(-2 * dt));
      updateSmoke(t);
      updateBirds(t, dt);
      updateRacoon(t);
    },
  };
}
