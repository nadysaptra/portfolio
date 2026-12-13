/**
 * Night sounds, synthesised live with the Web Audio API so nothing is downloaded: a soft wind
 * bed, two crickets chirping out of step, and an owl now and then. Off until the visitor turns it
 * on (browsers only allow audio after a click anyway). Crickets grow louder as the night deepens.
 */

const MASTER_VOLUME = 0.6;
const SCHEDULE_AHEAD = 1.2; // seconds of chirps queued in advance
const TICK_MS = 300;

function noiseBuffer(ctx, seconds) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function createWind(ctx, out) {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx, 4);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  // Slow gusts: an LFO nudging the volume and the filter.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.08;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.03;
  const lfoFilter = ctx.createGain();
  lfoFilter.gain.value = 160;
  lfo.connect(lfoGain).connect(gain.gain);
  lfo.connect(lfoFilter).connect(filter.frequency);
  source.connect(filter).connect(gain).connect(out);
  source.start();
  lfo.start();
}

/** A cricket: a steady high tone whose volume is pulsed into chirps. */
function createCricket(ctx, out, { pitch, pan, period, offset }) {
  const osc = ctx.createOscillator();
  osc.frequency.value = pitch;
  const pulse = ctx.createGain();
  pulse.gain.value = 0;
  const level = ctx.createGain();
  level.gain.value = 0.02;
  const panner = ctx.createStereoPanner();
  panner.pan.value = pan;
  osc.connect(pulse).connect(level).connect(panner).connect(out);
  osc.start();

  let next = ctx.currentTime + offset;
  return {
    level,
    schedule(until) {
      while (next < until) {
        // One chirp = three quick pulses.
        for (let p = 0; p < 3; p++) {
          const at = next + p * 0.045;
          pulse.gain.setValueAtTime(0, at);
          pulse.gain.linearRampToValueAtTime(1, at + 0.008);
          pulse.gain.linearRampToValueAtTime(0, at + 0.03);
        }
        next += period * (0.9 + Math.random() * 0.2);
      }
    },
  };
}

/** Owl: "hoo … hoo-hoo-hooo", a falling, slightly wavering low tone. */
function hoot(ctx, out, at) {
  const notes = [
    [0, 0.45, 1],
    [0.75, 0.22, 0.8],
    [1.05, 0.22, 0.8],
    [1.35, 0.7, 1],
  ];
  const panner = ctx.createStereoPanner();
  panner.pan.value = Math.random() * 1.2 - 0.6;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  filter.connect(panner).connect(out);

  for (const [start, length, loud] of notes) {
    const t = at + start;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(390, t);
    osc.frequency.exponentialRampToValueAtTime(330, t + length);
    const vibrato = ctx.createOscillator();
    vibrato.frequency.value = 6;
    const vibratoDepth = ctx.createGain();
    vibratoDepth.gain.value = 4;
    vibrato.connect(vibratoDepth).connect(osc.frequency);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(0.09 * loud, t + 0.06);
    env.gain.setValueAtTime(0.09 * loud, t + length - 0.1);
    env.gain.linearRampToValueAtTime(0, t + length);
    osc.connect(env).connect(filter);
    osc.start(t);
    vibrato.start(t);
    osc.stop(t + length + 0.05);
    vibrato.stop(t + length + 0.05);
  }
}

export function createNightSounds() {
  let ctx = null;
  let master = null;
  let crickets = [];
  let timer = 0;
  let nextHoot = 0;
  let on = false;
  let night = 0;

  function build() {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    createWind(ctx, master);
    crickets = [
      createCricket(ctx, master, { pitch: 4600, pan: -0.5, period: 0.9, offset: 0.1 }),
      createCricket(ctx, master, { pitch: 4950, pan: 0.45, period: 1.15, offset: 0.5 }),
    ];
    nextHoot = ctx.currentTime + 4;
  }

  function tick() {
    const until = ctx.currentTime + SCHEDULE_AHEAD;
    crickets.forEach((c) => c.schedule(until));
    if (ctx.currentTime > nextHoot) {
      hoot(ctx, master, ctx.currentTime + 0.1);
      nextHoot = ctx.currentTime + 14 + Math.random() * 16;
    }
  }

  return {
    /** Returns whether sound is now on. */
    toggle() {
      on = !on;
      if (!ctx) build();
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      if (on) {
        ctx.resume();
        master.gain.linearRampToValueAtTime(MASTER_VOLUME, now + 1.2);
        tick();
        timer = setInterval(tick, TICK_MS);
      } else {
        master.gain.linearRampToValueAtTime(0, now + 0.6);
        clearInterval(timer);
        setTimeout(() => !on && ctx.suspend(), 700);
      }
      return on;
    },

    /** Crickets get louder as the tour moves deeper into the night. */
    update(tour) {
      if (!ctx || Math.abs(tour - night) < 0.02) return;
      night = tour;
      crickets.forEach((c) => c.level.gain.setTargetAtTime(0.015 + 0.02 * tour, ctx.currentTime, 0.5));
    },
  };
}
