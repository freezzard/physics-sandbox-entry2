// Chain-Reaction Physics Lab: five contrasting materials.
// bounce = restitution, grip = friction, breakImpulse = fracture threshold (0 = unbreakable).
// density scales mass. shardTint colors the debris a fracture throws.
export const MATERIALS = {
  steel: {
    label: 'Steel',
    bounce: 0.18,
    grip: 0.55,
    density: 3.2,
    breakImpulse: 0,
    fill: '#7d8aa0',
    edge: '#4d5a70',
    shardTint: '#7d8aa0',
    glow: '#aeb9cc',
  },
  wood: {
    label: 'Wood',
    bounce: 0.22,
    grip: 0.72,
    density: 1.0,
    breakImpulse: 620,
    fill: '#a9743f',
    edge: '#6e4520',
    shardTint: '#a9743f',
    glow: '#d9a05e',
  },
  glass: {
    label: 'Glass',
    bounce: 0.12,
    grip: 0.18,
    density: 0.9,
    breakImpulse: 300,
    fill: 'rgba(140, 220, 235, 0.55)',
    edge: '#5fb6c9',
    shardTint: '#8cdceb',
    glow: '#c8f2fa',
  },
  rubber: {
    label: 'Rubber',
    bounce: 0.82,
    grip: 0.9,
    density: 0.8,
    breakImpulse: 0,
    fill: '#d84545',
    edge: '#8f1f1f',
    shardTint: '#d84545',
    glow: '#ff7a6a',
  },
  tnt: {
    label: 'TNT',
    bounce: 0.15,
    grip: 0.6,
    density: 1.4,
    breakImpulse: 0,
    fill: '#c22e2e',
    edge: '#5f1010',
    shardTint: '#ff9a1f',
    glow: '#ffb020',
  },
};

export const MATERIAL_KEYS = ['steel', 'wood', 'glass', 'rubber', 'tnt'];

export function materialOf(key) {
  const found = MATERIALS[key] || MATERIALS.steel;
  return found;
}

export function isBreakable(key) {
  const mat = materialOf(key);
  const out = mat.breakImpulse > 0;
  return out;
}

export function breakableKeys() {
  const out = MATERIAL_KEYS.filter((k) => isBreakable(k));
  return out;
}

export function bounciestKey() {
  let best = MATERIAL_KEYS[0];
  for (const k of MATERIAL_KEYS) {
    const higher = MATERIALS[k].bounce > MATERIALS[best].bounce;
    if (higher) best = k;
  }
  return best;
}

export function massFor(kind, w, h, r, materialKey) {
  const mat = materialOf(materialKey);
  const areaBox = w * h;
  const areaBall = Math.PI * r * r;
  const area = kind === 'ball' ? areaBall : areaBox;
  const scaled = (area / 2500) * mat.density;
  const clamped = Math.max(0.25, Math.min(22, scaled));
  return clamped;
}

export function describeMaterial(key) {
  const mat = materialOf(key);
  const fragile = mat.breakImpulse > 0;
  const note = fragile ? 'shatters past ' + mat.breakImpulse + ' impulse' : 'holds together';
  const out = mat.label + ' - bounce ' + mat.bounce + ', ' + note;
  return out;
}

export function materialLegend() {
  const lines = MATERIAL_KEYS.map((k) => describeMaterial(k));
  const out = lines.join(' | ');
  return out;
}

// Palette for the lab: dark bench, warm wood, cold steel, hot TNT.
export const PALETTE = {
  bench: '#10141c',
  benchGrid: '#1b2230',
  benchEdge: '#232c3d',
  floor: '#1d2635',
  floorTop: '#2c3a52',
  hudInk: '#dfe7f2',
  hudDim: '#8b98ad',
  hudAccent: '#ffb020',
  vector: '#7ee0ff',
  contact: '#ffd76a',
  joint: '#9dff8a',
  spring: '#ff9de2',
  vortex: '#b78cff',
  well: '#5ec8ff',
  wind: '#8affd1',
};

export function tintForMaterial(key) {
  const mat = materialOf(key);
  return mat.fill;
}

export function edgeForMaterial(key) {
  const mat = materialOf(key);
  return mat.edge;
}

export function glowForMaterial(key) {
  const mat = materialOf(key);
  return mat.glow;
}

// Spawn defaults per material, so the toolbar drops sensible sizes.
export const SPAWN_DEFAULTS = {
  steel: { box: 58, ball: 26 },
  wood: { box: 54, ball: 24 },
  glass: { box: 50, ball: 22 },
  rubber: { box: 52, ball: 28 },
  tnt: { box: 48, ball: 24 },
};

export function spawnSizeFor(key, kind) {
  const entry = SPAWN_DEFAULTS[key] || SPAWN_DEFAULTS.wood;
  const out = entry[kind] || entry.box;
  return out;
}
