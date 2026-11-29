// Chain-Reaction Physics Lab: five one-click chaos presets.
// Every preset boots alive: parts already moving, a fuse already lit, a field already pulling.
// Coordinates are for the 1280x800 bench. All spawns are seeded through the world RNG.
// Composition rule: the action lives in the middle of the frame, not on the floor.
// Towers stand on a mid-air shelf, wrecker balls hang from the ceiling, pits are mounds.
import { worldAddBody, worldAddJoint, worldAddField, spawnDebris } from './engine.js';
import { massFor } from './materials.js';

export const PRESET_IDS = ['chain', 'ramp', 'domino', 'blast', 'bridge'];

export function presetMeta(id) {
  const table = {
    chain: { name: 'Chain Reaction', blurb: 'Domino line feeds a TNT-core tower on a high shelf. One spark, everything goes.' },
    ramp: { name: 'Ramp Run', blurb: 'Motor car launches off a high ramp into glass and crates.' },
    domino: { name: 'Domino Fall', blurb: 'A long wood-and-glass run ends in a TNT stack.' },
    blast: { name: 'Ball Pit Blast', blurb: 'Rubber storm over a gravity well. Light the fuse.' },
    bridge: { name: 'Bridge Break', blurb: 'Rope bridge, chain links, one very heavy steel block.' },
  };
  const found = table[id] || table.chain;
  return found;
}

function addBox(world, spec) {
  const mass = massFor('box', spec.w, spec.h, 0, spec.material);
  const body = worldAddBody(world, {
    kind: 'box',
    x: spec.x, y: spec.y,
    angle: spec.angle || 0,
    vx: spec.vx || 0, vy: spec.vy || 0, av: spec.av || 0,
    w: spec.w, h: spec.h,
    mass: mass, material: spec.material,
    tnt: spec.material === 'tnt',
    car: spec.car === true,
    born: 0,
  });
  return body;
}

function addBall(world, spec) {
  const mass = massFor('ball', 0, 0, spec.r, spec.material);
  const body = worldAddBody(world, {
    kind: 'ball',
    x: spec.x, y: spec.y,
    vx: spec.vx || 0, vy: spec.vy || 0, av: spec.av || 0,
    r: spec.r,
    mass: mass, material: spec.material,
    born: 0,
  });
  return body;
}

function addPlank(world, x, y, w, h, material, angle) {
  const body = addBox(world, { x: x, y: y, w: w, h: h, material: material, angle: angle || 0 });
  return body;
}

function addFloor(world) {
  const floor = worldAddBody(world, {
    kind: 'box', x: 640, y: 812, w: 1360, h: 26,
    mass: 100, material: 'steel', fixed: true, born: 0,
  });
  return floor;
}

function addWall(world, x, y, w, h) {
  const wall = worldAddBody(world, {
    kind: 'box', x: x, y: y, w: w, h: h,
    mass: 100, material: 'steel', fixed: true, born: 0,
  });
  return wall;
}

function addShelf(world, x, y, w) {
  const shelf = worldAddBody(world, {
    kind: 'box', x: x, y: y, w: w, h: 22,
    mass: 100, material: 'steel', fixed: true, born: 0,
  });
  const strutA = addWall(world, x - w / 2 + 14, y + 62, 16, 110);
  const strutB = addWall(world, x + w / 2 - 14, y + 62, 16, 110);
  return { shelf: shelf, strutA: strutA, strutB: strutB };
}

function buildTower(world, cx, baseY) {
  const rows = [];
  const rowH = 34;
  const rowW = [300, 252, 204, 156, 108];
  const mats = ['wood', 'steel', 'glass', 'wood', 'steel'];
  for (let r = 0; r < 5; r++) {
    const y = baseY - r * rowH - rowH / 2;
    const w = rowW[r];
    const mat = mats[r];
    const plank = addPlank(world, cx, y, w, 26, mat, 0);
    rows.push(plank);
    const left = addPlank(world, cx - w / 2 + 14, y - 30, 26, 34, 'wood', 0);
    rows.push(left);
    const right = addPlank(world, cx + w / 2 - 14, y - 30, 26, 34, 'wood', 0);
    rows.push(right);
  }
  const core = addBox(world, { x: cx, y: baseY - 5 * rowH - 18, w: 46, h: 46, material: 'tnt' });
  rows.push(core);
  const cap = addPlank(world, cx, baseY - 5 * rowH - 52, 130, 20, 'steel', 0);
  rows.push(cap);
  return { rows: rows, core: core, cap: cap };
}

function buildDominoRun(world, x0, y0, count, gap, matA, matB) {
  const made = [];
  for (let i = 0; i < count; i++) {
    const x = x0 + i * gap;
    const mat = i % 3 === 2 ? matB : matA;
    const tilt = i === 0 ? 0.32 : 0;
    const domino = addPlank(world, x, y0, 16, 74, mat, tilt);
    made.push(domino);
  }
  return made;
}

function buildCar(world, x, y, dir) {
  const chassis = addBox(world, { x: x, y: y, w: 118, h: 30, material: 'steel', car: true });
  chassis.vx = dir * 300;
  const out = { chassis: chassis };
  return out;
}

function buildRopeBridge(world, x0, x1, y) {
  const links = [];
  const count = 9;
  const step = (x1 - x0) / count;
  let prev = null;
  for (let i = 0; i <= count; i++) {
    const x = x0 + i * step;
    const link = addPlank(world, x, y, 44, 12, i % 2 === 0 ? 'wood' : 'steel', 0);
    links.push(link);
    const linked = prev !== null;
    if (linked) {
      worldAddJoint(world, { type: 'rope', a: prev.id, b: link.id, anchorA: { x: 22, y: 0 }, anchorB: { x: -22, y: 0 }, rest: 8 });
    }
    prev = link;
  }
  const postA = addWall(world, x0 - 8, y - 60, 16, 130);
  const postB = addWall(world, x1 + 8, y - 60, 16, 130);
  worldAddJoint(world, { type: 'rope', a: postA.id, b: links[0].id, anchorA: { x: 0, y: 40 }, anchorB: { x: -22, y: 0 }, rest: 10 });
  worldAddJoint(world, { type: 'rope', a: postB.id, b: links[links.length - 1].id, anchorA: { x: 0, y: 40 }, anchorB: { x: 22, y: 0 }, rest: 10 });
  return links;
}

function buildWrecker(world, anchorX, anchorY, ballX, ballY, ballR) {
  const anchor = addWall(world, anchorX, anchorY, 20, 20);
  const chainA = addBall(world, { x: anchorX, y: anchorY + 70, r: 11, material: 'steel' });
  const chainB = addBall(world, { x: anchorX, y: anchorY + 130, r: 11, material: 'steel' });
  const ball = addBall(world, { x: ballX, y: ballY, r: ballR, material: 'steel', vx: 120, vy: 0 });
  worldAddJoint(world, { type: 'hinge', a: anchor.id, b: chainA.id, anchorA: { x: 0, y: 0 }, anchorB: { x: 0, y: -11 } });
  worldAddJoint(world, { type: 'hinge', a: chainA.id, b: chainB.id, anchorA: { x: 0, y: 11 }, anchorB: { x: 0, y: -11 } });
  worldAddJoint(world, { type: 'rope', a: chainB.id, b: ball.id, anchorA: { x: 0, y: 11 }, anchorB: { x: 0, y: -ballR }, rest: 40 });
  return { anchor: anchor, chainA: chainA, chainB: chainB, ball: ball };
}

export function loadPreset(world, id) {
  world.bodies = [];
  world.joints = [];
  world.fields = [];
  world.rings = [];
  world.particles = [];
  world.contacts = [];
  world.stepCount = 0;
  world.time = 0;
  world.explosions = 0;
  world.fractures = 0;
  addFloor(world);
  addWall(world, -14, 400, 26, 860);
  addWall(world, 1294, 400, 26, 860);
  const floorY = 799;
  if (id === 'chain') loadChain(world, floorY);
  if (id === 'ramp') loadRamp(world, floorY);
  if (id === 'domino') loadDomino(world, floorY);
  if (id === 'blast') loadBlast(world, floorY);
  if (id === 'bridge') loadBridge(world, floorY);
  return presetMeta(id);
}

function loadChain(world, floorY) {
  const shelf = addShelf(world, 640, 430, 520);
  const tower = buildTower(world, 640, 419);
  buildDominoRun(world, 150, floorY - 37, 9, 46, 'wood', 'glass');
  const kicker = addBall(world, { x: 96, y: floorY - 60, r: 26, material: 'steel', vx: 190, vy: -40 });
  const springBase = worldAddBody(world, { kind: 'box', x: 1010, y: floorY - 14, w: 60, h: 28, mass: 100, material: 'steel', fixed: true, born: 0 });
  const springTop = addBox(world, { x: 1010, y: floorY - 96, w: 60, h: 22, material: 'rubber', angle: 0 });
  worldAddJoint(world, { type: 'spring', a: springBase.id, b: springTop.id, anchorA: { x: 0, y: -14 }, anchorB: { x: 0, y: 11 }, rest: 60, stiffness: 2600 });
  worldAddField(world, { type: 'vortex', x: 1080, y: 260, radius: 170, strength: 1500 });
  const wrecker = buildWrecker(world, 300, 46, 380, 260, 30);
  spawnDebris(world, 640, 320, 8, '#ffd76a', 120);
  return { shelf: shelf, tower: tower, kicker: kicker, wrecker: wrecker };
}

function loadRamp(world, floorY) {
  const pad = addShelf(world, 170, 420, 220);
  const car = buildCar(world, 170, 372, 1);
  car.chassis.vx = 300;
  car.chassis.vy = 0;
  const ramp = worldAddBody(world, { kind: 'box', x: 470, y: 520, w: 380, h: 22, angle: 0.5, mass: 100, material: 'steel', fixed: true, born: 0 });
  const rampPost = worldAddBody(world, { kind: 'box', x: 480, y: 600, w: 24, h: 130, mass: 100, material: 'wood', fixed: true, born: 0 });
  const stackX = 860;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4 - r; c++) {
      addBox(world, { x: stackX + c * 62 - (3 - r) * 31 + 31, y: floorY - 24 - r * 50, w: 56, h: 46, material: r === 1 ? 'glass' : 'wood' });
    }
  }
  const pane = addPlank(world, 1030, floorY - 110, 18, 220, 'glass', 0.1);
  const tnt = addBox(world, { x: 1100, y: floorY - 24, w: 48, h: 48, material: 'tnt' });
  worldAddField(world, { type: 'wind', x: 640, y: 470, radius: 380, strength: 260 });
  return { pad: pad, car: car, ramp: ramp, rampPost: rampPost, pane: pane, tnt: tnt };
}

function loadDomino(world, floorY) {
  buildDominoRun(world, 90, floorY - 37, 16, 52, 'wood', 'glass');
  const shelf = addShelf(world, 640, 420, 340);
  buildDominoRun(world, 500, 420 - 11 - 37, 6, 52, 'glass', 'wood');
  const shelfKicker = addBall(world, { x: 470, y: 420 - 60, r: 22, material: 'steel', vx: 200, vy: -20 });
  const curve = [];
  for (let i = 0; i < 6; i++) {
    const d = addPlank(world, 950 + i * 30, floorY - 37 - i * 12, 16, 74, i % 2 === 0 ? 'glass' : 'wood', -0.12 * i);
    curve.push(d);
  }
  const stack = [];
  for (let r = 0; r < 3; r++) {
    const b = addBox(world, { x: 1150, y: floorY - 24 - r * 50, w: 48, h: 46, material: 'tnt' });
    stack.push(b);
  }
  const ball = addBall(world, { x: 60, y: floorY - 120, r: 24, material: 'rubber', vx: 230, vy: 0 });
  const wrecker = buildWrecker(world, 700, 46, 760, 300, 26);
  worldAddField(world, { type: 'well', x: 1180, y: 200, radius: 200, strength: 900 });
  return { curve: curve, stack: stack, ball: ball, wrecker: wrecker };
}

function loadBlast(world, floorY) {
  const pit = [];
  const rows = [9, 7, 5, 3];
  let idx = 0;
  for (let r = 0; r < rows.length; r++) {
    const n = rows[r];
    const y = floorY - 30 - r * 52;
    for (let c = 0; c < n; c++) {
      const x = 640 + (c - (n - 1) / 2) * 58;
      const mat = idx % 4 === 0 ? 'steel' : idx % 4 === 1 ? 'rubber' : idx % 4 === 2 ? 'glass' : 'wood';
      const ball = addBall(world, { x: x, y: y, r: 24 + (idx % 3) * 3, material: mat, vx: (world.rng() - 0.5) * 60, vy: -20 });
      pit.push(ball);
      idx += 1;
    }
  }
  const core = addBox(world, { x: 640, y: floorY - 260, w: 54, h: 54, material: 'tnt' });
  core.fuse = 0.4;
  const well = worldAddField(world, { type: 'well', x: 640, y: 500, radius: 320, strength: 1300 });
  const vortex = worldAddField(world, { type: 'vortex', x: 1020, y: 240, radius: 190, strength: 1700 });
  const plank = addPlank(world, 1080, floorY - 200, 130, 20, 'wood', 0.5);
  return { pit: pit, core: core, well: well, vortex: vortex, plank: plank };
}

function loadBridge(world, floorY) {
  buildRopeBridge(world, 380, 900, floorY - 260);
  const block = addBox(world, { x: 640, y: floorY - 420, w: 74, h: 74, material: 'steel', vx: 0, vy: 30 });
  const chainLinks = [];
  for (let i = 0; i < 5; i++) {
    const link = addBall(world, { x: 300 + i * 26, y: 160 + i * 8, r: 12, material: 'steel' });
    chainLinks.push(link);
    const chained = i > 0;
    if (chained) {
      worldAddJoint(world, { type: 'hinge', a: chainLinks[i - 1].id, b: link.id, anchorA: { x: 12, y: 0 }, anchorB: { x: -12, y: 0 } });
    }
  }
  const anchor = addWall(world, 280, 150, 20, 20);
  worldAddJoint(world, { type: 'hinge', a: anchor.id, b: chainLinks[0].id, anchorA: { x: 0, y: 0 }, anchorB: { x: -12, y: 0 } });
  const crate = addBox(world, { x: 1050, y: floorY - 24, w: 60, h: 60, material: 'wood' });
  const glassPane = addPlank(world, 1120, floorY - 90, 16, 170, 'glass', 0);
  worldAddField(world, { type: 'vortex', x: 180, y: 220, radius: 150, strength: 1200 });
  return { block: block, chainLinks: chainLinks, crate: crate, glassPane: glassPane };
}

// Shot plans: fixed step counts at seed 7, tuned for peak mid-action.
// cover: tower stands on a high shelf, TNT core at mid-frame. Core lit at
// step 54, fuse burns 30 steps, blast at step 84, capture at step 96 is
// 12 steps (100 ms) after the blast: ring expanding, shards flying, tower
// mid-collapse, wrecker mid-swing, dominoes mid-topple on the floor below.
export function shotPlan(shot) {
  const plans = {
    cover: { preset: 'chain', steps: 96, fuseAt: 54 },
    car: { preset: 'ramp', steps: 170, fuseAt: 0 },
    domino: { preset: 'domino', steps: 120, fuseAt: 0 },
    chaos: { preset: 'blast', steps: 92, fuseAt: 0 },
  };
  const found = plans[shot] || plans.cover;
  return found;
}
