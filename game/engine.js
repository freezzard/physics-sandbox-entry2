// Chain-Reaction Physics Lab: custom 2D rigid-body engine, zero dependencies.
// Fixed step 1/120 s, seeded PRNG only, deterministic by construction.
// Bodies are circles or boxes; joints are rope, hinge, spring and motor.
// The ramp car is one rigid body (chassis, cabin and wheels drawn as one);
// hinge joints stay for chains, wreckers and bridges, where they are stable.
export const STEP_DT = 1 / 120;
export const MAX_BODIES = 150;
export const MAX_PARTICLES = 250;
export const WORLD_W = 1280;
export const WORLD_H = 800;
export const GRAVITY = 1500;

export function mulberry32(seedValue) {
  let state = seedValue >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const out = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return out;
  };
  return next;
}

export function makeVec(x, y) {
  const vec = { x: x, y: y };
  return vec;
}

export function vecAdd(a, b) {
  const out = { x: a.x + b.x, y: a.y + b.y };
  return out;
}

export function vecSub(a, b) {
  const out = { x: a.x - b.x, y: a.y - b.y };
  return out;
}

export function vecScale(a, s) {
  const out = { x: a.x * s, y: a.y * s };
  return out;
}

export function vecDot(a, b) {
  const out = a.x * b.x + a.y * b.y;
  return out;
}

export function vecLen(a) {
  const out = Math.sqrt(a.x * a.x + a.y * a.y);
  return out;
}

export function vecNorm(a) {
  const len = vecLen(a);
  const safe = len > 0.000001 ? len : 1;
  const out = { x: a.x / safe, y: a.y / safe };
  return out;
}

export function rotateVec(a, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const out = { x: a.x * c - a.y * s, y: a.x * s + a.y * c };
  return out;
}

export function projectVerts(verts, axis) {
  let min = Infinity;
  let max = -Infinity;
  for (const v of verts) {
    const d = vecDot(v, axis);
    const under = d < min;
    const over = d > max;
    if (under) min = d;
    if (over) max = d;
  }
  const out = { min: min, max: max };
  return out;
}

export function makeBody(spec) {
  const body = {
    id: spec.id,
    kind: spec.kind,
    x: spec.x,
    y: spec.y,
    angle: spec.angle || 0,
    vx: spec.vx || 0,
    vy: spec.vy || 0,
    av: spec.av || 0,
    w: spec.w || 0,
    h: spec.h || 0,
    r: spec.r || 0,
    mass: spec.mass || 1,
    material: spec.material || 'steel',
    fixed: spec.fixed === true,
    tnt: spec.tnt === true,
    car: spec.car === true,
    fuse: spec.fuse || 0,
    trail: [],
    sleep: 0,
    sleeping: false,
    dead: false,
    born: spec.born || 0,
  };
  body.invMass = body.fixed ? 0 : 1 / body.mass;
  const inertiaBox = body.mass * (body.w * body.w + body.h * body.h) / 12;
  const inertiaBall = 0.5 * body.mass * body.r * body.r;
  body.inertia = body.kind === 'ball' ? inertiaBall : inertiaBox;
  body.invInertia = body.fixed || body.inertia <= 0 ? 0 : 1 / body.inertia;
  return body;
}

export function bodyVerts(body) {
  const hw = body.w / 2;
  const hh = body.h / 2;
  const local = [
    { x: -hw, y: -hh },
    { x: hw, y: -hh },
    { x: hw, y: hh },
    { x: -hw, y: hh },
  ];
  const out = local.map((p) => {
    const spun = rotateVec(p, body.angle);
    const placed = { x: spun.x + body.x, y: spun.y + body.y };
    return placed;
  });
  return out;
}

export function makeWorld(seedValue) {
  const world = {
    seed: seedValue,
    rng: mulberry32(seedValue),
    bodies: [],
    joints: [],
    fields: [],
    rings: [],
    particles: [],
    contacts: [],
    stepCount: 0,
    time: 0,
    nextId: 1,
    explosions: 0,
    fractures: 0,
    gravity: GRAVITY,
    paused: false,
    slowmo: false,
  };
  return world;
}

export function worldAddBody(world, spec) {
  const capped = world.bodies.length >= MAX_BODIES;
  if (capped) {
    const rejected = null;
    return rejected;
  }
  const withId = Object.assign({}, spec, { id: world.nextId });
  world.nextId += 1;
  const body = makeBody(withId);
  world.bodies.push(body);
  return body;
}

export function worldAddJoint(world, joint) {
  const stored = Object.assign({ id: world.nextId }, joint);
  world.nextId += 1;
  world.joints.push(stored);
  return stored;
}

export function worldAddField(world, field) {
  const stored = Object.assign({ id: world.nextId, pulse: 0 }, field);
  world.nextId += 1;
  world.fields.push(stored);
  return stored;
}

export function spawnDebris(world, x, y, count, tint, speed) {
  let made = 0;
  for (let i = 0; i < count; i++) {
    const room = world.particles.length < MAX_PARTICLES;
    if (room) {
      const ang = world.rng() * Math.PI * 2;
      const spd = speed * (0.35 + world.rng() * 0.85);
      const mote = {
        x: x, y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - speed * 0.25,
        life: 0.55 + world.rng() * 0.6,
        size: 2 + world.rng() * 4,
        tint: tint,
        spin: (world.rng() - 0.5) * 12,
        rot: world.rng() * Math.PI,
      };
      world.particles.push(mote);
      made += 1;
    }
  }
  return made;
}

export function spawnRing(world, x, y, tint) {
  const ring = { x: x, y: y, radius: 8, width: 26, tint: tint, life: 1 };
  world.rings.push(ring);
  return ring;
}

export function applyImpulse(body, px, py, jx, jy) {
  const movable = body.fixed === false;
  if (movable) {
    body.vx += jx * body.invMass;
    body.vy += jy * body.invMass;
    const rx = px - body.x;
    const ry = py - body.y;
    const torque = rx * jy - ry * jx;
    body.av += torque * body.invInertia;
  }
}

export function wakeBody(body) {
  body.sleeping = false;
  body.sleep = 0;
}

export function explodeAt(world, x, y, power, radius) {
  world.explosions += 1;
  spawnRing(world, x, y, '#ffb020');
  spawnRing(world, x, y, '#ff5a1f');
  spawnDebris(world, x, y, 42, '#ff9a1f', 620);
  spawnDebris(world, x, y, 26, '#3a3f4a', 480);
  spawnDebris(world, x, y, 18, '#ffd76a', 760);
  for (const body of world.bodies) {
    const live = body.fixed === false && body.dead === false;
    if (live) {
      const dx = body.x - x;
      const dy = body.y - y;
      const dist = Math.sqrt(dx * dx + dy * dy) + 1;
      const inside = dist < radius;
      if (inside) {
        wakeBody(body);
        const fall = 1 - dist / radius;
        const push = power * fall;
        const dir = vecNorm({ x: dx, y: dy - radius * 0.18 });
        body.vx += dir.x * push;
        body.vy += dir.y * push - push * 0.22;
        body.av += (world.rng() - 0.5) * 9;
      }
    }
  }
  return power;
}

export function fractureBody(world, body, impulse, materials) {
  const mat = materials[body.material] || materials.steel;
  const breakable = mat.breakImpulse > 0 && body.kind === 'box';
  const strong = impulse > mat.breakImpulse;
  const canBreak = breakable && strong;
  if (canBreak === false) return 0;
  body.dead = true;
  world.fractures += 1;
  const shards = 2 + Math.floor(world.rng() * 3);
  const tint = mat.shardTint || '#8a6a45';
  spawnDebris(world, body.x, body.y, 14, tint, 340);
  for (let i = 0; i < shards; i++) {
    const frac = (i + 1) / (shards + 1);
    const along = (frac - 0.5) * body.w * 0.8;
    const off = rotateVec({ x: along, y: (world.rng() - 0.5) * body.h * 0.5 }, body.angle);
    const shard = worldAddBody(world, {
      kind: 'box',
      x: body.x + off.x,
      y: body.y + off.y,
      angle: body.angle + (world.rng() - 0.5) * 0.9,
      w: body.w / shards,
      h: body.h * (0.55 + world.rng() * 0.4),
      vx: body.vx + (world.rng() - 0.5) * 260,
      vy: body.vy - 60 - world.rng() * 160,
      av: (world.rng() - 0.5) * 8,
      mass: Math.max(0.2, body.mass / shards),
      material: body.material,
      born: world.stepCount,
    });
    const placed = shard !== null;
    if (placed) wakeBody(shard);
  }
  return shards;
}

function collidePair(world, a, b, materials) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  let depth = 0;
  let nx = 0;
  let ny = -1;
  let px = a.x;
  let py = a.y;
  let hit = false;
  const bothBalls = a.kind === 'ball' && b.kind === 'ball';
  if (bothBalls) {
    const overlap = a.r + b.r - dist;
    const touching = overlap > 0;
    if (touching) {
      hit = true;
      depth = overlap;
      const n = dist > 0.0001 ? vecNorm({ x: dx, y: dy }) : { x: 0, y: -1 };
      nx = n.x;
      ny = n.y;
      px = a.x + nx * (a.r - depth * 0.5);
      py = a.y + ny * (a.r - depth * 0.5);
    }
  }
  const ballBox = (a.kind === 'ball' && b.kind === 'box') || (a.kind === 'box' && b.kind === 'ball');
  if (ballBox) {
    const ball = a.kind === 'ball' ? a : b;
    const box = a.kind === 'box' ? a : b;
    const rel = rotateVec({ x: ball.x - box.x, y: ball.y - box.y }, -box.angle);
    const cx = Math.max(-box.w / 2, Math.min(box.w / 2, rel.x));
    const cy = Math.max(-box.h / 2, Math.min(box.h / 2, rel.y));
    const closest = rotateVec({ x: cx, y: cy }, box.angle);
    closest.x += box.x;
    closest.y += box.y;
    const ox = ball.x - closest.x;
    const oy = ball.y - closest.y;
    const od = Math.sqrt(ox * ox + oy * oy);
    const struck = od < ball.r;
    if (struck) {
      hit = true;
      const n = od > 0.0001 ? { x: ox / od, y: oy / od } : { x: 0, y: -1 };
      const flip = a.kind === 'ball' ? 1 : -1;
      nx = n.x * flip;
      ny = n.y * flip;
      depth = ball.r - od;
      px = closest.x;
      py = closest.y;
    }
  }
  const bothBoxes = a.kind === 'box' && b.kind === 'box';
  if (bothBoxes) {
    const axes = [
      rotateVec({ x: 1, y: 0 }, a.angle),
      rotateVec({ x: 0, y: 1 }, a.angle),
      rotateVec({ x: 1, y: 0 }, b.angle),
      rotateVec({ x: 0, y: 1 }, b.angle),
    ];
    let minOverlap = Infinity;
    let bestAxis = axes[0];
    let separated = false;
    for (const axis of axes) {
      const pa = projectVerts(bodyVerts(a), axis);
      const pb = projectVerts(bodyVerts(b), axis);
      const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
      const gap = overlap <= 0;
      if (gap) separated = true;
      const smaller = overlap < minOverlap;
      if (smaller) {
        minOverlap = overlap;
        bestAxis = axis;
      }
    }
    const overlapped = separated === false;
    if (overlapped) {
      hit = true;
      const facing = vecDot(bestAxis, { x: dx, y: dy }) < 0;
      const nxv = facing ? -bestAxis.x : bestAxis.x;
      const nyv = facing ? -bestAxis.y : bestAxis.y;
      nx = nxv;
      ny = nyv;
      depth = minOverlap;
      px = (a.x + b.x) / 2;
      py = (a.y + b.y) / 2;
    }
  }
  if (hit === false) return 0;
  const invSum = a.invMass + b.invMass;
  if (invSum <= 0) return 0;
  const shareA = a.invMass / invSum;
  const shareB = b.invMass / invSum;
  a.x -= nx * depth * shareA;
  a.y -= ny * depth * shareA;
  b.x += nx * depth * shareB;
  b.y += ny * depth * shareB;
  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const vn = rvx * nx + rvy * ny;
  const approaching = vn < 0;
  if (approaching === false) return 0;
  const matA = materials[a.material] || materials.steel;
  const matB = materials[b.material] || materials.steel;
  const restitution = Math.max(matA.bounce, matB.bounce);
  const friction = Math.sqrt(matA.grip * matB.grip);
  const jn = (-(1 + restitution) * vn) / invSum;
  applyImpulse(a, px, py, -nx * jn, -ny * jn);
  applyImpulse(b, px, py, nx * jn, ny * jn);
  const tx = -ny;
  const ty = nx;
  const vt = rvx * tx + rvy * ty;
  const jt = (-vt * friction) / invSum;
  const jtClamped = Math.max(-Math.abs(jn) * 0.9, Math.min(Math.abs(jn) * 0.9, jt));
  applyImpulse(a, px, py, -tx * jtClamped, -ty * jtClamped);
  applyImpulse(b, px, py, tx * jtClamped, ty * jtClamped);
  wakeBody(a);
  wakeBody(b);
  const impact = Math.abs(jn) * invSum;
  world.contacts.push({ x: px, y: py, mag: Math.min(1, impact / 900), life: 1 });
  const fracA = fractureBody(world, a, impact, materials);
  const fracB = fractureBody(world, b, impact, materials);
  const tntA = a.tnt && impact > 520;
  const tntB = b.tnt && impact > 520;
  if (tntA) a.fuse = 1;
  if (tntB) b.fuse = 1;
  const out = fracA + fracB;
  return out;
}

function solveJoints(world) {
  for (const joint of world.joints) {
    const a = world.bodies.find((b) => b.id === joint.a);
    const b = world.bodies.find((c) => c.id === joint.b);
    const present = a !== undefined && b !== undefined;
    if (present) {
      const pa = joint.anchorA ? vecAdd({ x: a.x, y: a.y }, rotateVec(joint.anchorA, a.angle)) : { x: a.x, y: a.y };
      const pb = joint.anchorB ? vecAdd({ x: b.x, y: b.y }, rotateVec(joint.anchorB, b.angle)) : { x: b.x, y: b.y };
      const delta = vecSub(pb, pa);
      const dist = vecLen(delta);
      const invSum = a.invMass + b.invMass;
      const n = dist > 0.0001 ? vecNorm(delta) : { x: 0, y: 0 };
      if (joint.type === 'rope') {
        const taut = dist > joint.rest;
        if (taut && invSum > 0) {
          const err = dist - joint.rest;
          const corr = err * 0.7;
          a.x += n.x * corr * (a.invMass / invSum);
          a.y += n.y * corr * (a.invMass / invSum);
          b.x -= n.x * corr * (b.invMass / invSum);
          b.y -= n.y * corr * (b.invMass / invSum);
        }
      }
      if (joint.type === 'hinge' || joint.type === 'motor') {
        const corr = dist * 0.85;
        if (invSum > 0) {
          a.x += n.x * corr * (a.invMass / invSum);
          a.y += n.y * corr * (a.invMass / invSum);
          b.x -= n.x * corr * (b.invMass / invSum);
          b.y -= n.y * corr * (b.invMass / invSum);
        }
        if (joint.type === 'motor') b.av += joint.speed * STEP_DT * 2.2;
      }
      if (joint.type === 'spring') {
        const stretch = dist - joint.rest;
        const force = -joint.stiffness * stretch;
        applyImpulse(a, pa.x, pa.y, -n.x * force * STEP_DT, -n.y * force * STEP_DT);
        applyImpulse(b, pb.x, pb.y, n.x * force * STEP_DT, n.y * force * STEP_DT);
      }
    }
  }
}

function applyFields(world) {
  for (const field of world.fields) {
    field.pulse += STEP_DT * 2;
    for (const body of world.bodies) {
      const live = body.fixed === false && body.dead === false && body.sleeping === false;
      if (live) {
        const dx = body.x - field.x;
        const dy = body.y - field.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const inside = dist < field.radius && dist > 1;
        if (inside) {
          const fall = 1 - dist / field.radius;
          if (field.type === 'vortex') {
            const tangent = vecNorm({ x: -dy, y: dx });
            const swirl = field.strength * fall;
            body.vx += tangent.x * swirl * STEP_DT;
            body.vy += tangent.y * swirl * STEP_DT;
            body.vy -= field.strength * 0.12 * fall * STEP_DT;
          }
          if (field.type === 'well') {
            const inward = vecNorm({ x: -dx, y: -dy });
            body.vx += inward.x * field.strength * fall * STEP_DT;
            body.vy += inward.y * field.strength * fall * STEP_DT;
          }
          if (field.type === 'wind') {
            body.vx += field.strength * fall * STEP_DT;
          }
          wakeBody(body);
        }
      }
    }
  }
}

export function stepWorld(world, materials) {
  if (world.paused) return world.stepCount;
  world.stepCount += 1;
  world.time += STEP_DT;
  world.contacts = world.contacts.filter((c) => c.life > 0.55);
  for (const c of world.contacts) c.life -= 0.09;
  for (const ring of world.rings) {
    ring.radius += 900 * STEP_DT;
    ring.life -= STEP_DT * 1.8;
    ring.width = Math.max(3, ring.width - 14 * STEP_DT);
  }
  world.rings = world.rings.filter((r) => r.life > 0);
  for (const p of world.particles) {
    p.life -= STEP_DT;
    p.x += p.vx * STEP_DT;
    p.y += p.vy * STEP_DT;
    p.vy += 900 * STEP_DT;
    p.vx *= 0.985;
    p.rot += p.spin * STEP_DT;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  applyFields(world);
  for (const body of world.bodies) {
    const live = body.fixed === false && body.dead === false && body.sleeping === false;
    if (live) {
      body.vy += world.gravity * STEP_DT;
      const driving = body.car;
      if (driving) {
        const target = 340;
        const push = Math.max(0, target - body.vx) * 0.06;
        body.vx += push;
      }
      body.x += body.vx * STEP_DT;
      body.y += body.vy * STEP_DT;
      body.angle += body.av * STEP_DT;
      const avDamp = body.car ? 0.88 : 0.995;
      body.av *= avDamp;
      const avCapped = body.car ? Math.max(-2.2, Math.min(2.2, body.av)) : body.av;
      body.av = avCapped;
      body.vx *= 0.999;
      const speed = Math.sqrt(body.vx * body.vx + body.vy * body.vy) + Math.abs(body.av) * 22;
      const slow = speed < 14;
      if (slow) body.sleep += 1;
      if (slow === false) body.sleep = 0;
      const tired = body.sleep > 72 && body.y < WORLD_H - 4;
      if (tired) body.sleeping = true;
      const moving = Math.abs(body.vx) > 60 || Math.abs(body.vy) > 60;
      if (moving) {
        body.trail.push({ x: body.x, y: body.y });
        if (body.trail.length > 14) body.trail.shift();
      }
      const fused = body.tnt && body.fuse > 0;
      if (fused) {
        body.fuse += STEP_DT * 2.4;
        const blown = body.fuse >= 1.6;
        if (blown) {
          body.dead = true;
          explodeAt(world, body.x, body.y, 640, 260);
        }
      }
      const fell = body.y > WORLD_H + 220;
      if (fell) body.dead = true;
    }
  }
  world.bodies = world.bodies.filter((b) => b.dead === false);
  for (let pass = 0; pass < 3; pass++) solveJoints(world);
  for (let i = 0; i < world.bodies.length; i++) {
    const a = world.bodies[i];
    for (let j = i + 1; j < world.bodies.length; j++) {
      const b = world.bodies[j];
      const bothFixed = a.fixed && b.fixed;
      const eitherSleeping = (a.sleeping && b.sleeping) || (a.sleeping && b.fixed) || (b.sleeping && a.fixed);
      const skip = bothFixed || eitherSleeping;
      const near = Math.abs(a.x - b.x) < 190 && Math.abs(a.y - b.y) < 190;
      const test = skip === false && near;
      if (test) collidePair(world, a, b, materials);
    }
  }
  for (const body of world.bodies) {
    const boxFloor = body.kind !== 'ball' && body.y > WORLD_H - 2;
    const ballFloor = body.kind === 'ball' && body.y + body.r > WORLD_H;
    if (boxFloor) {
      body.y = WORLD_H - 2;
      body.vy = body.vy < 0 ? body.vy : -body.vy * 0.25;
      body.av *= 0.7;
    }
    if (ballFloor) {
      body.y = WORLD_H - body.r;
      body.vy = body.vy < 0 ? body.vy : -body.vy * 0.3;
    }
    const leftWall = body.x < 4;
    const rightWall = body.x > WORLD_W - 4;
    if (leftWall) body.x = 4;
    if (rightWall) body.x = WORLD_W - 4;
    const ceiling = body.y < 4;
    if (ceiling) body.y = 4;
  }
  return world.stepCount;
}

export function worldSummary(world) {
  const moving = world.bodies.filter((b) => b.sleeping === false && b.fixed === false).length;
  const out = {
    bodies: world.bodies.length,
    moving: moving,
    joints: world.joints.length,
    fields: world.fields.length,
    particles: world.particles.length,
    explosions: world.explosions,
    fractures: world.fractures,
    steps: world.stepCount,
    time: world.time,
  };
  return out;
}
