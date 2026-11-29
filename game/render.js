// Chain-Reaction Physics Lab: canvas renderer.
// Draws bodies by material, motion trails, velocity vectors, contact flashes,
// joint lines, force-field glyphs, shockwave rings and debris. No sim logic here.
import { PALETTE, materialOf } from './materials.js';
import { bodyVerts } from './engine.js';

export function drawBench(ctx, w, h) {
  ctx.fillStyle = PALETTE.bench;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = PALETTE.benchGrid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 40; x < w; x += 40) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = 40; y < h; y += 40) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
  ctx.fillStyle = PALETTE.floor;
  ctx.fillRect(0, h - 14, w, 14);
  ctx.fillStyle = PALETTE.floorTop;
  ctx.fillRect(0, h - 16, w, 3);
}

export function drawFieldGlyph(ctx, field, time) {
  const pulse = 0.5 + 0.5 * Math.sin(field.pulse * 2 + time);
  ctx.save();
  ctx.globalAlpha = 0.75;
  if (field.type === 'vortex') {
    ctx.strokeStyle = PALETTE.vortex;
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(field.x, field.y, field.radius * (0.55 + 0.1 * pulse), time * 0.4, time * 0.4 + Math.PI * 1.5);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.vortex;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('VORTEX', field.x - 28, field.y - field.radius - 8);
    drawSwirlArrows(ctx, field);
  }
  if (field.type === 'well') {
    ctx.strokeStyle = PALETTE.well;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 7]);
    ctx.beginPath();
    ctx.arc(field.x, field.y, field.radius * 0.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(field.x, field.y, field.radius * 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.well;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('GRAVITY WELL', field.x - 52, field.y - field.radius - 8);
  }
  if (field.type === 'wind') {
    ctx.strokeStyle = PALETTE.wind;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const yy = field.y - 60 + i * 40;
      ctx.moveTo(field.x - 90, yy);
      ctx.lineTo(field.x + 90, yy);
      ctx.moveTo(field.x + 90, yy);
      ctx.lineTo(field.x + 70, yy - 8);
      ctx.moveTo(field.x + 90, yy);
      ctx.lineTo(field.x + 70, yy + 8);
    }
    ctx.stroke();
    ctx.fillStyle = PALETTE.wind;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('WIND', field.x - 22, field.y - 84);
  }
  ctx.restore();
}

function drawSwirlArrows(ctx, field) {
  ctx.strokeStyle = PALETTE.vortex;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) {
    const a = field.pulse * 1.4 + (i * Math.PI * 2) / 3;
    const r = field.radius * 0.42;
    const x = field.x + Math.cos(a) * r;
    const y = field.y + Math.sin(a) * r;
    const tx = -Math.sin(a);
    const ty = Math.cos(a);
    ctx.beginPath();
    ctx.moveTo(x - tx * 14, y - ty * 14);
    ctx.lineTo(x + tx * 14, y + ty * 14);
    ctx.moveTo(x + tx * 14, y + ty * 14);
    ctx.lineTo(x + tx * 4 - ty * 7, y + ty * 4 + tx * 7);
    ctx.moveTo(x + tx * 14, y + ty * 14);
    ctx.lineTo(x + tx * 4 + ty * 7, y + ty * 4 - tx * 7);
    ctx.stroke();
  }
}

export function drawTrails(ctx, world) {
  for (const body of world.bodies) {
    const points = body.trail;
    const long = points.length > 2;
    if (long) {
      const mat = materialOf(body.material);
      ctx.strokeStyle = mat.glow;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

export function drawJoints(ctx, world) {
  for (const joint of world.joints) {
    const a = world.bodies.find((b) => b.id === joint.a);
    const b = world.bodies.find((c) => c.id === joint.b);
    const present = a !== undefined && b !== undefined;
    if (present) {
      const ax = a.x + (joint.anchorA ? joint.anchorA.x : 0);
      const ay = a.y + (joint.anchorA ? joint.anchorA.y : 0);
      const bx = b.x + (joint.anchorB ? joint.anchorB.x : 0);
      const by = b.y + (joint.anchorB ? joint.anchorB.y : 0);
      if (joint.type === 'spring') {
        ctx.strokeStyle = PALETTE.spring;
        ctx.lineWidth = 2.5;
        drawCoil(ctx, ax, ay, bx, by, 7);
      }
      if (joint.type === 'rope') {
        ctx.strokeStyle = PALETTE.joint;
        ctx.lineWidth = 2;
        ctx.beginPath();
        const sag = 14;
        const mx = (ax + bx) / 2;
        const my = (ay + by) / 2 + sag;
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(mx, my, bx, by);
        ctx.stroke();
      }
      if (joint.type === 'hinge' || joint.type === 'motor') {
        ctx.strokeStyle = PALETTE.joint;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.fillStyle = joint.type === 'motor' ? '#ffb020' : PALETTE.joint;
        ctx.beginPath();
        ctx.arc(ax, ay, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawCoil(ctx, x0, y0, x1, y1, turns) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.sqrt(dx * dx + dy * dy);
  const nx = len > 0.001 ? dx / len : 1;
  const ny = len > 0.001 ? dy / len : 0;
  const px = -ny;
  const py = nx;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (let i = 1; i <= turns * 2; i++) {
    const t = i / (turns * 2);
    const off = (i % 2 === 0 ? 1 : -1) * 7;
    ctx.lineTo(x0 + dx * t + px * off, y0 + dy * t + py * off);
  }
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

export function drawBody(ctx, body) {
  const mat = materialOf(body.material);
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.rotate(body.angle);
  if (body.kind === 'ball') {
    ctx.beginPath();
    ctx.arc(0, 0, body.r, 0, Math.PI * 2);
    ctx.fillStyle = mat.fill;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = mat.edge;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(body.r * 0.8, 0);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    const shine = body.r * 0.45;
    ctx.beginPath();
    ctx.arc(-shine * 0.4, -shine * 0.5, body.r * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fill();
  }
  if (body.kind === 'box') {
    const hw = body.w / 2;
    const hh = body.h / 2;
    ctx.fillStyle = mat.fill;
    ctx.fillRect(-hw, -hh, body.w, body.h);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = mat.edge;
    ctx.strokeRect(-hw, -hh, body.w, body.h);
    if (body.material === 'wood') {
      ctx.strokeStyle = 'rgba(60,30,5,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-hw + 4, 0);
      ctx.lineTo(hw - 4, 0);
      ctx.stroke();
    }
    if (body.material === 'glass') {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-hw + 8, hh - 6);
      ctx.lineTo(-hw + 22, -hh + 8);
      ctx.stroke();
    }
    if (body.material === 'tnt') {
      ctx.fillStyle = '#1c1c1c';
      ctx.fillRect(-hw, -6, body.w, 12);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TNT', 0, 1);
    }
    if (body.fixed) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(-hw, -hh, body.w, body.h);
    }
    if (body.car) {
      ctx.fillStyle = 'rgba(140, 220, 235, 0.55)';
      ctx.fillRect(-38, -hh - 22, 58, 24);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#5fb6c9';
      ctx.strokeRect(-38, -hh - 22, 58, 24);
      const spin = body.x * 0.045;
      for (const wx of [-38, 38]) {
        ctx.save();
        ctx.translate(wx, hh - 2);
        ctx.rotate(spin);
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fillStyle = '#d84545';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#8f1f1f';
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(17, 0);
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
    }
  }
  ctx.restore();
  if (body.tnt && body.fuse > 0) {
    const blink = 0.5 + 0.5 * Math.sin(body.fuse * 40);
    ctx.save();
    ctx.globalAlpha = 0.45 + 0.5 * blink;
    ctx.strokeStyle = '#ff5a1f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(body.x, body.y, 34 + blink * 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawRings(ctx, world) {
  for (const ring of world.rings) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ring.life);
    ctx.strokeStyle = ring.tint;
    ctx.lineWidth = ring.width;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = Math.max(0, ring.life) * 0.5;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6));
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.tint;
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
    ctx.restore();
  }
}

export function drawVectors(ctx, world, show) {
  if (show === false) return;
  for (const body of world.bodies) {
    const speed = Math.sqrt(body.vx * body.vx + body.vy * body.vy);
    const fast = speed > 90;
    if (fast) {
      const scale = 0.14;
      const ex = body.x + body.vx * scale;
      const ey = body.y + body.vy * scale;
      ctx.strokeStyle = PALETTE.vector;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(body.x, body.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      const ang = Math.atan2(body.vy, body.vx);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - Math.cos(ang - 0.45) * 10, ey - Math.sin(ang - 0.45) * 10);
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - Math.cos(ang + 0.45) * 10, ey - Math.sin(ang + 0.45) * 10);
      ctx.stroke();
    }
  }
  for (const c of world.contacts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0.25, c.life);
    ctx.fillStyle = PALETTE.contact;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 2 + c.mag * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.contact;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 5 + c.mag * 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawWorld(ctx, world, opts) {
  const w = 1280;
  const h = 800;
  drawBench(ctx, w, h);
  for (const field of world.fields) drawFieldGlyph(ctx, field, world.time);
  if (opts.trails) drawTrails(ctx, world);
  if (opts.joints) drawJoints(ctx, world);
  for (const body of world.bodies) {
    const hiddenFloor = body.fixed && body.y > 790;
    const visible = hiddenFloor === false;
    if (visible) drawBody(ctx, body);
  }
  drawRings(ctx, world);
  drawParticles(ctx, world);
  if (opts.vectors) drawVectors(ctx, world, true);
}

export function drawOverlayLabel(ctx, text, x, y) {
  ctx.save();
  ctx.font = 'bold 12px system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(10,14,20,0.72)';
  ctx.fillRect(x - 6, y - 16, tw + 12, 22);
  ctx.fillStyle = PALETTE.hudInk;
  ctx.fillText(text, x, y);
  ctx.restore();
}
