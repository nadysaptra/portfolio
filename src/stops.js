/**
 * Camera stops for the scroll tour — one per <section class="stop"> in index.html, in order.
 *
 * anchor    – node name to look at: a model node (GLTFLoader strips dots: "Windows.002" → "Windows002")
 *             or a prop from props.js ('Workstation', 'Homelab', 'Whiteboard', 'Car', 'Tablet');
 *             null = centre of the ground patch
 * azimuth   – degrees around the target (0 = +Z, 90 = +X, 270 = −X where the front door is)
 * elevation – degrees above the target (negative looks up from below)
 * distance  – multiple of the ground patch's bounding radius
 * lift      – vertical offset of the look target, as a multiple of that radius
 * shift     – optional sideways offset of the look target (screen-right), same units;
 *             positive moves the subject left (clear of a right-hand panel), negative right
 * stacked   – optional overrides for the stacked layout (phones, portrait tablets)
 */
export const STOPS = [
  { anchor: null, azimuth: 300, elevation: 24, distance: 2.4, lift: 0.35 }, // Intro — whole scene
  { anchor: 'Stairs', azimuth: 285, elevation: 12, distance: 0.9, lift: 0.1 }, // About — front door
  { anchor: 'Workstation', azimuth: 34, elevation: 24, distance: 0.38, lift: 0.04, shift: 0.05 }, // Now — the desk, close up
  {
    anchor: 'Car',
    // 120° is clear of the redwood foliage, the pole at (−4.5, −5.1) and the whiteboard (raycast-checked).
    azimuth: 120,
    elevation: 20,
    distance: 0.85,
    lift: 0.02,
    shift: -0.16, // wide panel on the left; keep the car right of it
    stacked: { distance: 0.55, shift: 0 },
  }, // 2019–23 — the car by the path
  { anchor: 'Racoon', azimuth: 215, elevation: 14, distance: 0.55, lift: 0.05, shift: 0.22 }, // 2013–19 — the racoon
  { anchor: 'Tablet', azimuth: 252, elevation: 14, distance: 0.24, lift: 0, shift: -0.05 }, // Projects — tablet on the stump
  { anchor: 'Whiteboard', azimuth: 285, elevation: 16, distance: 0.42, lift: -0.01, shift: 0.08 }, // Skills — the whiteboard
  { anchor: 'Studies', azimuth: 285, elevation: 22, distance: 0.26, lift: 0.02 }, // Education — books and cap on a stump
  { anchor: null, azimuth: 255, elevation: 30, distance: 2.5, lift: 0.3 }, // Contact — wide pull-back
];
