// Chain-Reaction Physics Lab: app shell, tools, HUD and deterministic shots.
// Boot loads the Chain Reaction preset alive. ?shot=<name>&seed=<n> runs a fixed
// number of 1/120 s steps synchronously, renders once, then freezes for capture.
import { makeWorld, stepWorld, worldAddBody, worldAddField, explodeAt, spawnDebris, worldSummary, WORLD_W, WORLD_H } from './engine.js';
import { MATERIALS, MATERIAL_KEYS, materialOf, massFor } from './materials.js';
import { loadPreset, presetMeta, shotPlan, PRESET_IDS } from './scenes.js';
import { drawWorld, drawOverlayLabel } from './render.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot') || '';
const seedParam = Number.parseInt(params.get('seed') || '7', 10);
const seedValue = Number.isFinite(seedParam) ? seedParam : 7;
const shotMode = shotName !== '';

const canvas = document.getElementById('bench');
const ctx = canvas.getContext('2d');
const world = makeWorld(seedValue);

const ui = {
  tool: 'grab',
  material: 'wood',
  preset: 'chain',
  showVectors: true,
  showJoints: true,
  showTrails: true,
  mouseX: 0,
  mouseY: 0,
  mouseDown: false,
  dragBody: null,
  fps: 60,
  frameCount: 0,
  lastTick: 0,
  shotDone: false,
  fuseLit: false,
  message: 'Drag parts. Drop a bomb. Watch it chain.',
};

const presetButtons = {};
const toolButtons = {};
const materialButtons = {};

function el(id) {
  const found = document.getElementById(id);
  return found;
}

function setMessage(text) {
  ui.message = text;
  const bar = el('message');
  const present = bar !== null;
  if (present) bar.textContent = text;
}

function refreshHud() {
  const sum = worldSummary(world);
  const hud = el('hud');
  const meta = presetMeta(ui.preset);
  const slow = world.slowmo ? 'SLOW-MO 0.25x' : 'REALTIME';
  const paused = world.paused ? 'PAUSED' : slow;
  const line = meta.name + '  |  bodies ' + sum.bodies + '  |  moving ' + sum.moving + '  |  fractures ' + sum.fractures + '  |  booms ' + sum.explosions + '  |  ' + paused;
  const hudPresent = hud !== null;
  if (hudPresent) hud.textContent = line;
  const counts = el('counts');
  const countsPresent = counts !== null;
  if (countsPresent) counts.textContent = 't=' + world.time.toFixed(2) + 's step ' + sum.steps + ' fps ' + ui.fps;
}

function buildToolbar() {
  const presetRow = el('presets');
  for (const id of PRESET_IDS) {
    const meta = presetMeta(id);
    const btn = document.createElement('button');
    btn.className = 'preset-btn';
    btn.textContent = meta.name;
    btn.title = meta.blurb;
    btn.addEventListener('click', () => {
      loadPreset(world, id);
      ui.preset = id;
      ui.fuseLit = false;
      markPresetButtons();
      setMessage(meta.name + ': ' + meta.blurb);
      refreshHud();
    });
    presetRow.appendChild(btn);
    presetButtons[id] = btn;
  }
  const tools = [
    ['grab', 'Grab / drag'],
    ['box', 'Spawn box'],
    ['ball', 'Spawn ball'],
    ['bomb', 'Drop TNT'],
    ['vortex', 'Place vortex'],
    ['well', 'Place gravity well'],
    ['erase', 'Erase part'],
  ];
  const toolRow = el('tools');
  for (const pair of tools) {
    const key = pair[0];
    const label = pair[1];
    const btn = document.createElement('button');
    btn.className = 'tool-btn';
    btn.textContent = label;
    btn.addEventListener('click', () => {
      ui.tool = key;
      markToolButtons();
      setMessage(label + ' ready. Click the bench.');
    });
    toolRow.appendChild(btn);
    toolButtons[key] = btn;
  }
  const matRow = el('materials');
  for (const key of MATERIAL_KEYS) {
    const mat = materialOf(key);
    const btn = document.createElement('button');
    btn.className = 'mat-btn';
    btn.textContent = mat.label;
    btn.style.borderColor = mat.edge;
    btn.addEventListener('click', () => {
      ui.material = key;
      markMaterialButtons();
      setMessage(mat.label + ' selected for spawns.');
    });
    matRow.appendChild(btn);
    materialButtons[key] = btn;
  }
  const slowBtn = el('slowmo');
  slowBtn.addEventListener('click', () => {
    world.slowmo = world.slowmo === false;
    slowBtn.textContent = world.slowmo ? 'Slow-mo: ON 0.25x' : 'Slow-mo: OFF';
    refreshHud();
  });
  const pauseBtn = el('pause');
  pauseBtn.addEventListener('click', () => {
    world.paused = world.paused === false;
    pauseBtn.textContent = world.paused ? 'Resume' : 'Pause';
    refreshHud();
  });
  const stepBtn = el('step');
  stepBtn.addEventListener('click', () => {
    world.paused = true;
    stepWorld(world, MATERIALS);
    refreshHud();
    drawFrame();
  });
  const resetBtn = el('reset');
  resetBtn.addEventListener('click', () => {
    loadPreset(world, ui.preset);
    ui.fuseLit = false;
    setMessage('Preset reloaded, alive from the first frame.');
    refreshHud();
  });
  const vecBtn = el('vectors');
  vecBtn.addEventListener('click', () => {
    ui.showVectors = ui.showVectors === false;
    vecBtn.textContent = ui.showVectors ? 'Vectors: ON' : 'Vectors: OFF';
  });
  const jointBtn = el('joints');
  jointBtn.addEventListener('click', () => {
    ui.showJoints = ui.showJoints === false;
    jointBtn.textContent = ui.showJoints ? 'Joints: ON' : 'Joints: OFF';
  });
  const trailBtn = el('trails');
  trailBtn.addEventListener('click', () => {
    ui.showTrails = ui.showTrails === false;
    trailBtn.textContent = ui.showTrails ? 'Trails: ON' : 'Trails: OFF';
  });
  const boomBtn = el('boom');
  boomBtn.addEventListener('click', () => {
    explodeAt(world, ui.mouseX || 640, ui.mouseY || 400, 640, 260);
    setMessage('Shockwave fired. Watch the chain.');
    refreshHud();
  });
  markPresetButtons();
  markToolButtons();
  markMaterialButtons();
}

function markPresetButtons() {
  for (const id of PRESET_IDS) {
    const btn = presetButtons[id];
    const active = id === ui.preset;
    btn.classList.toggle('active', active);
  }
}

function markToolButtons() {
  for (const key of Object.keys(toolButtons)) {
    const btn = toolButtons[key];
    btn.classList.toggle('active', key === ui.tool);
  }
}

function markMaterialButtons() {
  for (const key of MATERIAL_KEYS) {
    const btn = materialButtons[key];
    btn.classList.toggle('active', key === ui.material);
  }
}

function pickBody(x, y) {
  let best = null;
  let bestD = Infinity;
  for (const body of world.bodies) {
    const movable = body.fixed === false;
    if (movable) {
      const dx = body.x - x;
      const dy = body.y - y;
      const d = Math.sqrt(dx * dx + dy * dy);
      const reach = body.kind === 'ball' ? body.r + 12 : Math.max(body.w, body.h) * 0.6 + 12;
      const inside = d < reach && d < bestD;
      if (inside) {
        bestD = d;
        best = body;
      }
    }
  }
  return best;
}

function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  const sx = canvas.width / rect.width;
  const sy = canvas.height / rect.height;
  const out = { x: (evt.clientX - rect.left) * sx, y: (evt.clientY - rect.top) * sy };
  return out;
}

function onPointerDown(evt) {
  const pos = canvasPos(evt);
  ui.mouseX = pos.x;
  ui.mouseY = pos.y;
  ui.mouseDown = true;
  if (ui.tool === 'grab') {
    const body = pickBody(pos.x, pos.y);
    ui.dragBody = body;
    const grabbed = body !== null;
    if (grabbed) {
      body.sleeping = false;
      body.sleep = 0;
    }
  }
  if (ui.tool === 'box') {
    const w = 54;
    const h = 54;
    const mass = massFor('box', w, h, 0, ui.material);
    worldAddBody(world, { kind: 'box', x: pos.x, y: pos.y, w: w, h: h, mass: mass, material: ui.material, tnt: ui.material === 'tnt' });
    setMessage(materialOf(ui.material).label + ' box dropped.');
  }
  if (ui.tool === 'ball') {
    const r = 26;
    const mass = massFor('ball', 0, 0, r, ui.material);
    worldAddBody(world, { kind: 'ball', x: pos.x, y: pos.y, r: r, mass: mass, material: ui.material });
    setMessage(materialOf(ui.material).label + ' ball dropped.');
  }
  if (ui.tool === 'bomb') {
    const body = worldAddBody(world, { kind: 'box', x: pos.x, y: pos.y, w: 48, h: 48, mass: 2.4, material: 'tnt', tnt: true });
    const placed = body !== null;
    if (placed) body.fuse = 1;
    setMessage('TNT lit. Clear the bench.');
  }
  if (ui.tool === 'vortex') {
    worldAddField(world, { type: 'vortex', x: pos.x, y: pos.y, radius: 170, strength: 1500 });
    setMessage('Vortex placed. It pulls everything sideways.');
  }
  if (ui.tool === 'well') {
    worldAddField(world, { type: 'well', x: pos.x, y: pos.y, radius: 210, strength: 1100 });
    setMessage('Gravity well placed. Watch things fall in.');
  }
  if (ui.tool === 'erase') {
    const body = pickBody(pos.x, pos.y);
    const found = body !== null;
    if (found) {
      body.dead = true;
      spawnDebris(world, body.x, body.y, 10, '#8b98ad', 200);
      setMessage('Part removed.');
    }
  }
  refreshHud();
}

function onPointerMove(evt) {
  const pos = canvasPos(evt);
  ui.mouseX = pos.x;
  ui.mouseY = pos.y;
  const dragging = ui.mouseDown && ui.dragBody !== null;
  if (dragging) {
    const body = ui.dragBody;
    const dx = pos.x - body.x;
    const dy = pos.y - body.y;
    body.vx = dx * 9;
    body.vy = dy * 9;
    body.sleeping = false;
    body.sleep = 0;
  }
}

function onPointerUp() {
  ui.mouseDown = false;
  ui.dragBody = null;
}

function onKey(evt) {
  const key = evt.key.toLowerCase();
  if (key === ' ') {
    evt.preventDefault();
    world.paused = world.paused === false;
    const pauseBtn = el('pause');
    pauseBtn.textContent = world.paused ? 'Resume' : 'Pause';
    refreshHud();
  }
  if (key === 's') {
    world.slowmo = world.slowmo === false;
    const slowBtn = el('slowmo');
    slowBtn.textContent = world.slowmo ? 'Slow-mo: ON 0.25x' : 'Slow-mo: OFF';
    refreshHud();
  }
  if (key === 'b') {
    explodeAt(world, 640, 380, 640, 260);
    setMessage('Shockwave fired from the middle.');
    refreshHud();
  }
  if (key === 'r') {
    loadPreset(world, ui.preset);
    ui.fuseLit = false;
    refreshHud();
  }
  if (key === '1' || key === '2' || key === '3' || key === '4' || key === '5') {
    const idx = Number.parseInt(key, 10) - 1;
    const id = PRESET_IDS[idx];
    loadPreset(world, id);
    ui.preset = id;
    ui.fuseLit = false;
    markPresetButtons();
    refreshHud();
  }
}

function drawFrame() {
  drawWorld(ctx, world, { trails: ui.showTrails, joints: ui.showJoints, vectors: ui.showVectors });
  drawOverlayLabel(ctx, 'CHAIN-REACTION PHYSICS LAB', 16, 26);
  const meta = presetMeta(ui.preset);
  drawOverlayLabel(ctx, meta.name, 16, 52);
}

function tick(now) {
  const dtMs = ui.lastTick === 0 ? 16.7 : now - ui.lastTick;
  ui.lastTick = now;
  ui.frameCount += 1;
  const fpsTick = ui.frameCount % 30 === 0;
  if (fpsTick) ui.fps = Math.max(1, Math.round(1000 / Math.max(1, dtMs)));
  const stepsPerFrame = world.slowmo ? 1 : 2;
  for (let i = 0; i < stepsPerFrame; i++) stepWorld(world, MATERIALS);
  drawFrame();
  const hudTick = ui.frameCount % 20 === 0;
  if (hudTick) refreshHud();
  window.requestAnimationFrame(tick);
}

function runShot() {
  const plan = shotPlan(shotName);
  loadPreset(world, plan.preset);
  ui.preset = plan.preset;
  const total = plan.steps;
  for (let s = 0; s < total; s++) {
    const lightNow = plan.fuseAt > 0 && s === plan.fuseAt && ui.fuseLit === false;
    if (lightNow) {
      const tnt = world.bodies.find((b) => b.tnt && b.dead === false);
      const found = tnt !== undefined;
      if (found) tnt.fuse = 1;
      ui.fuseLit = true;
    }
    stepWorld(world, MATERIALS);
  }
  drawFrame();
  document.title = 'shot-' + shotName + '-seed-' + seedValue;
  const done = document.createElement('div');
  done.id = 'shot-done';
  done.textContent = 'shot ' + shotName + ' steps ' + total;
  document.body.appendChild(done);
  ui.shotDone = true;
  window.__shotReady = true;
  refreshHud();
}

function boot() {
  buildToolbar();
  loadPreset(world, 'chain');
  ui.preset = 'chain';
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('keydown', onKey);
  setMessage('Chain Reaction loaded alive. Press B for a shockwave, Space to pause, S for slow-mo.');
  refreshHud();
  const shotPage = shotMode;
  if (shotPage) document.body.classList.add('shot');
  if (shotMode) {
    runShot();
    return;
  }
  window.requestAnimationFrame(tick);
}

boot();
