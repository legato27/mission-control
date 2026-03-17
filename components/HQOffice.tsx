'use client';

import { useRef, useEffect, useCallback } from 'react';
import { useStore } from '@/lib/store';
import type { Agent } from '@/lib/types';

// ── Grid constants ────────────────────────────────────────────────────────────
const TW = 64;
const TH = 32;
const GRID_W = 16;
const GRID_H = 12;

// ── Color palette ─────────────────────────────────────────────────────────────
const C = {
  bg: '#0f0e0b',
  floorA: '#ddd0a4',
  floorB: '#cabe90',
  wallTop: '#302818',
  wallFront: '#1e1810',
  wallSide: '#181410',
  deskTop: '#c4982e',
  deskFront: '#8a681a',
  deskSide: '#7a5812',
  monBody: '#282830',
  monFront: '#181820',
  monSide: '#101018',
  monScreen: '#0a1830',
  monScreenOn: '#1a3860',
  chairTop: '#8a6840',
  chairFront: '#5a4020',
  chairSide: '#4a3018',
  confTop: '#c8a048',
  confFront: '#986820',
  confSide: '#886018',
  sofaTop: '#6888b8',
  sofaFront: '#4060a0',
  sofaSide: '#385090',
  cushTop: '#7898c8',
  cushFront: '#5878b0',
  ctTop: '#b8a060',
  ctFront: '#887030',
  ctSide: '#786020',
  bsTop: '#9a7850',
  bsFront: '#6a4828',
  bsSide: '#5a3818',
  potTop: '#c06838',
  potFront: '#904820',
  potSide: '#803010',
  leaf: '#508040',
  tvTop: '#282828',
  tvFront: '#181818',
  tvSide: '#101010',
} as const;

// Agent shirt colors by slot index
const SHIRTS = [
  { top: '#1a9090', front: '#107070', side: '#0a5858' },
  { top: '#2050c0', front: '#1030a0', side: '#0a2080' },
  { top: '#1a8870', front: '#106050', side: '#0a4838' },
  { top: '#c02848', front: '#901830', side: '#780818' },
  { top: '#508028', front: '#385818', side: '#283808' },
  { top: '#808848', front: '#606028', side: '#484818' },
  { top: '#8030c0', front: '#6010a0', side: '#480880' },
  { top: '#c07820', front: '#a05810', side: '#883808' },
];

// ── Isometric helpers ─────────────────────────────────────────────────────────
function ts(gx: number, gy: number, gz: number, px: number, py: number, sc: number) {
  return {
    x: ((gx - gy) * TW / 2) * sc + px,
    y: ((gx + gy) * TH / 2 - gz * TH) * sc + py,
  };
}

type Ctx = CanvasRenderingContext2D;
type Pt = { x: number; y: number };

function fill(ctx: Ctx, pts: Pt[], color: string) {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

/** Draw an isometric box. "front" = north face (gy-min), "side" = east face (gx-max) */
function box(
  ctx: Ctx,
  gx: number, gy: number, gz: number,
  w: number, d: number, h: number,
  cTop: string, cFront: string, cSide: string,
  px: number, py: number, sc: number,
) {
  const a  = ts(gx,     gy,     gz + h, px, py, sc);
  const b  = ts(gx + w, gy,     gz + h, px, py, sc);
  const c  = ts(gx + w, gy + d, gz + h, px, py, sc);
  const d_ = ts(gx,     gy + d, gz + h, px, py, sc);
  const e  = ts(gx,     gy,     gz,     px, py, sc);
  const f  = ts(gx + w, gy,     gz,     px, py, sc);
  const g  = ts(gx + w, gy + d, gz,     px, py, sc);
  fill(ctx, [a, b, f, e], cFront);
  fill(ctx, [b, c, g, f], cSide);
  fill(ctx, [a, b, c, d_], cTop);
}

// ── Furniture ─────────────────────────────────────────────────────────────────
function drawDesk(ctx: Ctx, gx: number, gy: number, active: boolean, px: number, py: number, sc: number) {
  box(ctx, gx, gy, 0, 1.6, 0.85, 0.48, C.deskTop, C.deskFront, C.deskSide, px, py, sc);
  box(ctx, gx + 0.65, gy + 0.08, 0.48, 0.25, 0.08, 0.06, C.monBody, C.monFront, C.monSide, px, py, sc);
  const screenCol = active ? C.monScreenOn : C.monScreen;
  box(ctx, gx + 0.4, gy + 0.04, 0.54, 0.75, 0.06, 0.42, screenCol, C.monFront, C.monSide, px, py, sc);
  if (active) {
    const sp = ts(gx + 0.78, gy + 0.03, 0.75, px, py, sc);
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#4090ff';
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y, 28 * sc, 14 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  box(ctx, gx + 0.35, gy + 0.95, 0, 0.9, 0.7, 0.42, C.chairTop, C.chairFront, C.chairSide, px, py, sc);
  box(ctx, gx + 0.35, gy + 1.05, 0.42, 0.9, 0.12, 0.46, C.chairTop, C.chairFront, C.chairSide, px, py, sc);
}

function drawHexTable(ctx: Ctx, gx: number, gy: number, px: number, py: number, sc: number) {
  box(ctx, gx,       gy + 0.6, 0, 2.8, 1.4, 0.42, C.confTop, C.confFront, C.confSide, px, py, sc);
  box(ctx, gx + 0.4, gy,       0, 2.0, 0.65, 0.42, C.confTop, C.confFront, C.confSide, px, py, sc);
  box(ctx, gx + 0.4, gy + 2.0, 0, 2.0, 0.55, 0.42, C.confTop, C.confFront, C.confSide, px, py, sc);
}

function drawSofa(ctx: Ctx, gx: number, gy: number, px: number, py: number, sc: number) {
  box(ctx, gx,        gy,        0,    2.6, 1.0,  0.38, C.sofaTop, C.sofaFront, C.sofaSide, px, py, sc);
  box(ctx, gx,        gy,        0.38, 2.6, 0.22, 0.58, C.sofaTop, C.sofaFront, C.sofaSide, px, py, sc);
  box(ctx, gx + 0.12, gy + 0.1,  0.38, 1.1, 0.72, 0.18, C.cushTop, C.cushFront, C.sofaFront, px, py, sc);
  box(ctx, gx + 1.38, gy + 0.1,  0.38, 1.1, 0.72, 0.18, C.cushTop, C.cushFront, C.sofaFront, px, py, sc);
  box(ctx, gx,        gy,        0,    0.2, 1.0,  0.56, C.sofaTop, C.sofaFront, C.sofaSide, px, py, sc);
  box(ctx, gx + 2.4,  gy,        0,    0.2, 1.0,  0.56, C.sofaTop, C.sofaFront, C.sofaSide, px, py, sc);
  box(ctx, gx + 0.5,  gy + 1.15, 0,    1.6, 0.8,  0.24, C.ctTop, C.ctFront, C.ctSide, px, py, sc);
}

function drawBookshelf(ctx: Ctx, gx: number, gy: number, px: number, py: number, sc: number) {
  box(ctx, gx, gy, 0, 0.55, 1.5, 2.1, C.bsTop, C.bsFront, C.bsSide, px, py, sc);
  const bookColors = ['#c83030', '#3050c0', '#30a040', '#c09020', '#903090', '#3090a0'];
  for (let shelf = 0; shelf < 5; shelf++) {
    const bz = 0.2 + shelf * 0.36;
    for (let bi = 0; bi < bookColors.length; bi++) {
      box(ctx, gx + 0.05, gy + 0.1 + bi * 0.22, bz, 0.44, 0.18, 0.28,
        bookColors[bi], bookColors[bi], bookColors[bi], px, py, sc);
    }
  }
}

function drawPlant(ctx: Ctx, gx: number, gy: number, px: number, py: number, sc: number) {
  box(ctx, gx, gy, 0, 0.52, 0.52, 0.38, C.potTop, C.potFront, C.potSide, px, py, sc);
  const stem = ts(gx + 0.26, gy + 0.26, 0.55, px, py, sc);
  const r = 16 * sc;
  ctx.fillStyle = C.leaf;
  ctx.beginPath();
  ctx.ellipse(stem.x, stem.y - r * 0.5, r, r * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#406830';
  ctx.beginPath();
  ctx.ellipse(stem.x - r * 0.7, stem.y, r * 0.75, r * 0.55, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#608848';
  ctx.beginPath();
  ctx.ellipse(stem.x + r * 0.7, stem.y, r * 0.75, r * 0.55, 0.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawWallTV(ctx: Ctx, gx: number, gy: number, px: number, py: number, sc: number) {
  box(ctx, gx, gy, 1.2, 1.5, 0.1, 0.8, C.tvTop, C.tvFront, C.tvSide, px, py, sc);
  box(ctx, gx + 0.1, gy + 0.05, 1.25, 1.3, 0.05, 0.65, '#0a1a30', '#081020', '#060c18', px, py, sc);
}

// ── Voxel agent ───────────────────────────────────────────────────────────────
function drawAgent(
  ctx: Ctx,
  gx: number, gy: number,
  idx: number,
  name: string,
  status: string,
  phase: number,
  isMoving: boolean,
  px: number, py: number, sc: number,
) {
  const s = SHIRTS[idx % SHIRTS.length];
  // Idle bob vs walk bounce
  const bob = isMoving
    ? Math.abs(Math.sin(phase * 2)) * 0.022
    : Math.sin(phase) * 0.025;

  // Legs swing forward/back (gy offset) when walking
  const legOffset = isMoving ? Math.sin(phase) * 0.09 : 0;
  const pants = { top: '#383028', front: '#282018', side: '#201810' };
  box(ctx, gx + 0.06, gy + 0.05 + legOffset,  bob, 0.22, 0.32, 0.34, pants.top, pants.front, pants.side, px, py, sc);
  box(ctx, gx + 0.32, gy + 0.05 - legOffset,  bob, 0.22, 0.32, 0.34, pants.top, pants.front, pants.side, px, py, sc);

  // Body (shirt)
  box(ctx, gx,        gy,        bob + 0.34, 0.60, 0.40, 0.52, s.top, s.front, s.side, px, py, sc);

  // Arms swing opposite to legs
  const armOffset = isMoving ? Math.sin(phase) * 0.07 : 0;
  box(ctx, gx - 0.14, gy - armOffset, bob + 0.44, 0.12, 0.34, 0.42, s.top, s.front, s.side, px, py, sc);
  box(ctx, gx + 0.60, gy + armOffset, bob + 0.44, 0.12, 0.34, 0.42, s.top, s.front, s.side, px, py, sc);

  // Head
  box(ctx, gx + 0.02, gy + 0.02, bob + 0.86, 0.54, 0.38, 0.46, '#f8d0a0', '#e0b880', '#c8a068', px, py, sc);

  // Eyes
  const eyeL = ts(gx + 0.12, gy + 0.015, bob + 1.10, px, py, sc);
  const eyeR = ts(gx + 0.35, gy + 0.015, bob + 1.10, px, py, sc);
  ctx.fillStyle = '#201810';
  ctx.fillRect(eyeL.x - 2.5 * sc, eyeL.y - 2.5 * sc, 4 * sc, 4 * sc);
  ctx.fillRect(eyeR.x - 2.5 * sc, eyeR.y - 2.5 * sc, 4 * sc, 4 * sc);

  // Name label
  const labelPt = ts(gx + 0.28, gy + 0.2, bob + 1.55, px, py, sc);
  const dotColor = status === 'active' ? '#40e040' : '#e04040';
  const charW  = Math.round(7.5 * sc);
  const labelW = name.length * charW + Math.round(28 * sc);
  const labelH = Math.round(18 * sc);
  const lx = labelPt.x - labelW / 2;
  const ly = labelPt.y - labelH / 2;

  ctx.fillStyle = '#131108ee';
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(lx, ly, labelW, labelH, 3 * sc);
    ctx.fill();
  } else {
    ctx.fillRect(lx, ly, labelW, labelH);
  }
  ctx.fillStyle = dotColor;
  ctx.beginPath();
  ctx.arc(lx + 9 * sc, labelPt.y, 4 * sc, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.max(9, Math.round(10 * sc))}px monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(name, labelPt.x + 5 * sc, labelPt.y + Math.round(3.5 * sc));
}

// ── Monster draw functions ────────────────────────────────────────────────────

/** Slime: wide low blob that bounces */
function drawSlime(ctx: Ctx, gx: number, gy: number, bob: number, colorIdx: number, px: number, py: number, sc: number) {
  const palettes = [
    { top: '#40c040', front: '#208020', side: '#186018' },
    { top: '#40a8c0', front: '#207888', side: '#185868' },
    { top: '#c0a840', front: '#887020', side: '#685010' },
    { top: '#a040c0', front: '#682888', side: '#481868' },
  ];
  const c = palettes[colorIdx % palettes.length];
  const bounce = Math.abs(Math.sin(bob)) * 0.09;
  const squash  = 1 - bounce * 0.3; // squash when in air

  box(ctx, gx,        gy,        bounce,           0.58, 0.55, 0.30 * squash, c.top, c.front, c.side, px, py, sc);
  box(ctx, gx + 0.12, gy + 0.08, bounce + 0.28 * squash, 0.34, 0.34, 0.22, c.top, c.front, c.side, px, py, sc);

  // Eyes
  const el = ts(gx + 0.16, gy + 0.06, bounce + 0.43 * squash, px, py, sc);
  const er = ts(gx + 0.32, gy + 0.06, bounce + 0.43 * squash, px, py, sc);
  ctx.fillStyle = '#fff';
  ctx.fillRect(el.x - 3 * sc, el.y - 2.5 * sc, 5 * sc, 5 * sc);
  ctx.fillRect(er.x - 3 * sc, er.y - 2.5 * sc, 5 * sc, 5 * sc);
  ctx.fillStyle = '#101010';
  ctx.fillRect(el.x - 1 * sc, el.y - 1 * sc, 3 * sc, 3 * sc);
  ctx.fillRect(er.x - 1 * sc, er.y - 1 * sc, 3 * sc, 3 * sc);
}

/** Ghost: semi-transparent floating figure */
function drawGhost(ctx: Ctx, gx: number, gy: number, bob: number, px: number, py: number, sc: number) {
  const float = Math.sin(bob * 0.7) * 0.18;
  ctx.save();
  ctx.globalAlpha = 0.72;
  box(ctx, gx,        gy,        0.22 + float, 0.52, 0.48, 0.52, '#d8dce8', '#b0b8cc', '#9098b0', px, py, sc);
  box(ctx, gx + 0.04, gy + 0.04, 0.72 + float, 0.44, 0.40, 0.42, '#e8ecf8', '#c8cce0', '#a8acc8', px, py, sc);
  // Wispy tail
  box(ctx, gx + 0.04, gy + 0.02, 0.04 + float, 0.18, 0.44, 0.22, '#c0c8d8', '#9098a8', '#707888', px, py, sc);
  box(ctx, gx + 0.30, gy + 0.02, 0.04 + float, 0.18, 0.44, 0.22, '#c0c8d8', '#9098a8', '#707888', px, py, sc);
  ctx.restore();
  // Eyes always opaque
  const el = ts(gx + 0.12, gy + 0.02, 1.00 + float, px, py, sc);
  const er = ts(gx + 0.32, gy + 0.02, 1.00 + float, px, py, sc);
  ctx.fillStyle = '#101828';
  ctx.beginPath(); ctx.ellipse(el.x, el.y, 4 * sc, 5 * sc, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(er.x, er.y, 4 * sc, 5 * sc, 0, 0, Math.PI * 2); ctx.fill();
}

/** Goblin: short green humanoid */
function drawGoblin(ctx: Ctx, gx: number, gy: number, bob: number, px: number, py: number, sc: number) {
  const b  = Math.sin(bob) * 0.022;
  const gs = { top: '#60c048', front: '#408028', side: '#306018' };
  const cl = { top: '#8a6030', front: '#604018', side: '#482808' };
  // Legs
  box(ctx, gx + 0.08, gy + 0.06, b, 0.18, 0.26, 0.26, cl.top, cl.front, cl.side, px, py, sc);
  box(ctx, gx + 0.30, gy + 0.06, b, 0.18, 0.26, 0.26, cl.top, cl.front, cl.side, px, py, sc);
  // Body
  box(ctx, gx + 0.02, gy + 0.02, b + 0.26, 0.52, 0.34, 0.40, cl.top, cl.front, cl.side, px, py, sc);
  // Arms (green skin)
  box(ctx, gx - 0.10, gy + 0.02, b + 0.34, 0.10, 0.28, 0.32, gs.top, gs.front, gs.side, px, py, sc);
  box(ctx, gx + 0.54, gy + 0.02, b + 0.34, 0.10, 0.28, 0.32, gs.top, gs.front, gs.side, px, py, sc);
  // Head (oversized)
  box(ctx, gx,        gy,        b + 0.66, 0.56, 0.36, 0.42, gs.top, gs.front, gs.side, px, py, sc);
  // Ears
  box(ctx, gx - 0.10, gy + 0.08, b + 0.86, 0.10, 0.20, 0.16, gs.top, gs.front, gs.side, px, py, sc);
  box(ctx, gx + 0.56, gy + 0.08, b + 0.86, 0.10, 0.20, 0.16, gs.top, gs.front, gs.side, px, py, sc);
  // Yellow eyes
  const el = ts(gx + 0.10, gy - 0.01, b + 0.92, px, py, sc);
  const er = ts(gx + 0.34, gy - 0.01, b + 0.92, px, py, sc);
  ctx.fillStyle = '#f8e040';
  ctx.fillRect(el.x - 3 * sc, el.y - 2 * sc, 5 * sc, 4 * sc);
  ctx.fillRect(er.x - 3 * sc, er.y - 2 * sc, 5 * sc, 4 * sc);
  ctx.fillStyle = '#101010';
  ctx.fillRect(el.x, el.y - 1 * sc, 2 * sc, 2 * sc);
  ctx.fillRect(er.x, er.y - 1 * sc, 2 * sc, 2 * sc);
}

/** Imp: tiny red demon with horns and wings */
function drawImp(ctx: Ctx, gx: number, gy: number, bob: number, px: number, py: number, sc: number) {
  const b    = Math.sin(bob) * 0.025;
  const skin = { top: '#c03828', front: '#902018', side: '#701008' };
  const dark = { top: '#401810', front: '#280c08', side: '#180804' };
  // Legs
  box(ctx, gx + 0.10, gy + 0.05, b, 0.15, 0.22, 0.22, dark.top, dark.front, dark.side, px, py, sc);
  box(ctx, gx + 0.30, gy + 0.05, b, 0.15, 0.22, 0.22, dark.top, dark.front, dark.side, px, py, sc);
  // Body
  box(ctx, gx + 0.04, gy + 0.02, b + 0.22, 0.48, 0.32, 0.36, skin.top, skin.front, skin.side, px, py, sc);
  // Wings (dark flat panels)
  box(ctx, gx - 0.14, gy + 0.04, b + 0.28, 0.16, 0.26, 0.30, dark.top, dark.front, dark.side, px, py, sc);
  box(ctx, gx + 0.54, gy + 0.04, b + 0.28, 0.16, 0.26, 0.30, dark.top, dark.front, dark.side, px, py, sc);
  // Head
  box(ctx, gx + 0.06, gy + 0.02, b + 0.58, 0.44, 0.32, 0.36, skin.top, skin.front, skin.side, px, py, sc);
  // Horns
  box(ctx, gx + 0.10, gy + 0.02, b + 0.92, 0.08, 0.08, 0.16, dark.top, dark.front, dark.side, px, py, sc);
  box(ctx, gx + 0.38, gy + 0.02, b + 0.92, 0.08, 0.08, 0.16, dark.top, dark.front, dark.side, px, py, sc);
  // Glowing orange eyes
  const el = ts(gx + 0.12, gy - 0.01, b + 0.76, px, py, sc);
  const er = ts(gx + 0.30, gy - 0.01, b + 0.76, px, py, sc);
  ctx.fillStyle = '#ff8820';
  ctx.fillRect(el.x - 2 * sc, el.y - 2 * sc, 4 * sc, 4 * sc);
  ctx.fillRect(er.x - 2 * sc, er.y - 2 * sc, 4 * sc, 4 * sc);
}

// ── Office layout ─────────────────────────────────────────────────────────────
const DESK_SLOTS = [
  { gx: 1.2, gy: 1.0 },
  { gx: 4.5, gy: 1.0 },
  { gx: 7.8, gy: 1.0 },
  { gx: 1.2, gy: 4.8 },
  { gx: 4.5, gy: 4.8 },
  { gx: 7.8, gy: 4.8 },
  { gx: 1.2, gy: 8.5 },
  { gx: 4.5, gy: 8.5 },
];

// Wander destinations spread around the office
const WANDER_SPOTS = [
  { gx: 11.8, gy: 2.2 },
  { gx: 11.2, gy: 6.8 },
  { gx: 10.8, gy: 9.8 },
  { gx:  3.0, gy: 3.0 },
  { gx:  6.5, gy: 3.2 },
  { gx:  8.2, gy: 6.5 },
  { gx:  2.5, gy: 10.2 },
  { gx:  5.8, gy: 10.0 },
  { gx:  3.5, gy: 7.0 },
  { gx:  7.0, gy: 10.5 },
  { gx:  1.5, gy: 5.5 },
  { gx:  6.0, gy: 7.5 },
];

const STATIC: Array<{ type: string; gx: number; gy: number }> = [
  { type: 'hexTable',   gx: 10.5, gy: 0.8 },
  { type: 'hexTable',   gx: 10.0, gy: 5.0 },
  { type: 'sofa',       gx:  9.5, gy: 8.2 },
  { type: 'bookshelf',  gx: 14.0, gy: 1.0 },
  { type: 'bookshelf',  gx: 14.0, gy: 3.8 },
  { type: 'bookshelf',  gx: 14.0, gy: 6.6 },
  { type: 'plant',      gx:  0.4, gy: 9.5 },
  { type: 'plant',      gx:  9.0, gy: 0.3 },
  { type: 'plant',      gx: 13.4, gy: 9.5 },
  { type: 'wallTV',     gx:  0.5, gy: 0.0 },
];

// ── Movement types ────────────────────────────────────────────────────────────
type DrawItem = { depth: number; draw: () => void };

type Walker = {
  gx: number; gy: number;  // current position
  tx: number; ty: number;  // target position
  timer: number;           // frames until new target picked
  phase: number;           // animation phase
};

type MonsterType = 'slime' | 'ghost' | 'goblin' | 'imp';
type Monster = {
  id: string;
  type: MonsterType;
  gx: number; gy: number;
  tx: number; ty: number;
  speed: number;
  timer: number;
  bob: number;
  colorIdx: number;
};

const MONSTER_SPOTS = [
  ...WANDER_SPOTS,
  { gx: 4.0,  gy: 5.5 },
  { gx: 9.5,  gy: 5.0 },
  { gx: 12.5, gy: 9.0 },
  { gx: 7.5,  gy: 5.0 },
  { gx: 3.0,  gy: 11.0 },
  { gx: 1.5,  gy: 3.5 },
];

function makeMonsters(): Monster[] {
  return [
    { id: 'm0', type: 'slime',  gx: 3.5,  gy: 5.5,  tx: 6.0,  ty: 4.0,  speed: 0.012, timer: 80,  bob: 0.0, colorIdx: 0 },
    { id: 'm1', type: 'ghost',  gx: 12.0, gy: 3.0,  tx: 11.0, ty: 7.0,  speed: 0.018, timer: 60,  bob: 1.5, colorIdx: 0 },
    { id: 'm2', type: 'goblin', gx: 6.5,  gy: 9.0,  tx: 4.0,  ty: 7.5,  speed: 0.022, timer: 50,  bob: 3.0, colorIdx: 0 },
    { id: 'm3', type: 'imp',    gx: 8.5,  gy: 2.5,  tx: 10.0, ty: 3.5,  speed: 0.028, timer: 40,  bob: 0.7, colorIdx: 0 },
    { id: 'm4', type: 'slime',  gx: 2.0,  gy: 2.0,  tx: 5.0,  ty: 9.0,  speed: 0.010, timer: 100, bob: 2.3, colorIdx: 2 },
  ];
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function HQOffice() {
  const canvasRef   = useRef<HTMLCanvasElement>(null);
  const ctxRef      = useRef<CanvasRenderingContext2D | null>(null);
  const dprRef      = useRef(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
  const agentsRef   = useRef<Agent[]>([]);
  const panRef      = useRef({ x: 0, y: 0 });
  const scaleRef    = useRef(1.0);
  const walkersRef  = useRef<Map<string, Walker>>(new Map());
  const monstersRef = useRef<Monster[]>(makeMonsters());
  const rafRef      = useRef<number>(0);
  const dragging    = useRef(false);
  const lastMouse   = useRef({ x: 0, y: 0 });
  const initialized = useRef(false);

  const agents = useStore(s => s.agents);

  // Sync agents to ref; init walkers for new agents
  useEffect(() => {
    agentsRef.current = agents;
    agents.forEach((a, i) => {
      if (!walkersRef.current.has(a.id)) {
        const slot  = DESK_SLOTS[i] ?? DESK_SLOTS[0];
        const startX = slot.gx + 0.5;
        const startY = slot.gy + 1.55;
        walkersRef.current.set(a.id, {
          gx: startX, gy: startY,
          tx: startX, ty: startY,
          timer: 60 + Math.floor(Math.random() * 120),
          phase: i * (Math.PI * 2 / Math.max(agents.length, 1)),
        });
      }
    });
  }, [agents]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx    = ctxRef.current;
    if (!canvas || !ctx) return;

    const dpr  = dprRef.current;
    const cssW = canvas.width / dpr;
    const cssH = canvas.height / dpr;
    const px   = panRef.current.x;
    const py   = panRef.current.y;
    const sc   = scaleRef.current;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, cssW, cssH);

    // ── Floor ──
    ctx.strokeStyle = '#00000022';
    ctx.lineWidth = 0.5;
    for (let gx = 0; gx < GRID_W; gx++) {
      for (let gy = 0; gy < GRID_H; gy++) {
        const color = (gx + gy) % 2 === 0 ? C.floorA : C.floorB;
        const pts = [
          ts(gx,     gy,     0, px, py, sc),
          ts(gx + 1, gy,     0, px, py, sc),
          ts(gx + 1, gy + 1, 0, px, py, sc),
          ts(gx,     gy + 1, 0, px, py, sc),
        ];
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.stroke();
      }
    }

    // ── Walls (north + west edge) ──
    for (let gx = 0; gx < GRID_W; gx++) {
      box(ctx, gx, -0.12, 0, 1, 0.12, 2.8, C.wallTop, C.wallFront, C.wallSide, px, py, sc);
    }
    for (let gy = 0; gy < GRID_H; gy++) {
      box(ctx, -0.12, gy, 0, 0.12, 1, 2.8, C.wallTop, C.wallFront, C.wallSide, px, py, sc);
    }

    // ── Collect depth-sorted items ──
    const items: DrawItem[] = [];

    // Static furniture
    for (const el of STATIC) {
      const { type, gx, gy } = el;
      items.push({
        depth: gx + gy,
        draw: () => {
          if (type === 'hexTable')  drawHexTable(ctx, gx, gy, px, py, sc);
          if (type === 'sofa')      drawSofa(ctx, gx, gy, px, py, sc);
          if (type === 'bookshelf') drawBookshelf(ctx, gx, gy, px, py, sc);
          if (type === 'plant')     drawPlant(ctx, gx, gy, px, py, sc);
          if (type === 'wallTV')    drawWallTV(ctx, gx, gy, px, py, sc);
        },
      });
    }

    // Desks
    const ags = agentsRef.current;
    DESK_SLOTS.forEach((slot, i) => {
      if (i >= ags.length) return;
      const active = ags[i].status === 'active';
      items.push({
        depth: slot.gx + slot.gy,
        draw: () => drawDesk(ctx, slot.gx, slot.gy, active, px, py, sc),
      });
    });

    // Agents (walker positions)
    ags.forEach((agent, i) => {
      const w = walkersRef.current.get(agent.id);
      if (!w) return;
      const dx = w.tx - w.gx;
      const dy = w.ty - w.gy;
      const isMoving = dx * dx + dy * dy > 0.006;
      items.push({
        depth: w.gx + w.gy + 0.01,
        draw: () => drawAgent(ctx, w.gx, w.gy, i, agent.name, agent.status, w.phase, isMoving, px, py, sc),
      });
    });

    // Monsters
    for (const m of monstersRef.current) {
      const { gx: mx, gy: my } = m;
      items.push({
        depth: mx + my + 0.005,
        draw: () => {
          if (m.type === 'slime')  drawSlime(ctx, mx, my, m.bob, m.colorIdx, px, py, sc);
          if (m.type === 'ghost')  drawGhost(ctx, mx, my, m.bob, px, py, sc);
          if (m.type === 'goblin') drawGoblin(ctx, mx, my, m.bob, px, py, sc);
          if (m.type === 'imp')    drawImp(ctx, mx, my, m.bob, px, py, sc);
        },
      });
    }

    // Painter's algorithm sort
    items.sort((a, b) => a.depth - b.depth);
    for (const item of items) item.draw();

    ctx.restore();
  }, []);

  // Animation loop — updates all movement state then redraws
  useEffect(() => {
    const AGENT_SPEED = 0.022;

    const loop = () => {
      // ── Agent walkers ──
      walkersRef.current.forEach(w => {
        w.phase += 0.05;
        const dx   = w.tx - w.gx;
        const dy   = w.ty - w.gy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > AGENT_SPEED) {
          w.gx += (dx / dist) * AGENT_SPEED;
          w.gy += (dy / dist) * AGENT_SPEED;
        } else {
          w.gx = w.tx;
          w.gy = w.ty;
          if (--w.timer <= 0) {
            const spot = WANDER_SPOTS[Math.floor(Math.random() * WANDER_SPOTS.length)];
            w.tx = Math.max(0.5, Math.min(GRID_W - 1, spot.gx + (Math.random() - 0.5) * 0.8));
            w.ty = Math.max(0.5, Math.min(GRID_H - 1, spot.gy + (Math.random() - 0.5) * 0.8));
            w.timer = 90 + Math.floor(Math.random() * 150);
          }
        }
      });

      // ── Monsters ──
      for (const m of monstersRef.current) {
        m.bob += 0.04;
        const dx   = m.tx - m.gx;
        const dy   = m.ty - m.gy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > m.speed) {
          m.gx += (dx / dist) * m.speed;
          m.gy += (dy / dist) * m.speed;
        } else {
          m.gx = m.tx;
          m.gy = m.ty;
          if (--m.timer <= 0) {
            const spot = MONSTER_SPOTS[Math.floor(Math.random() * MONSTER_SPOTS.length)];
            m.tx = Math.max(0.5, Math.min(GRID_W - 1, spot.gx + (Math.random() - 0.5) * 1.2));
            m.ty = Math.max(0.5, Math.min(GRID_H - 1, spot.gy + (Math.random() - 0.5) * 1.2));
            m.timer = 60 + Math.floor(Math.random() * 180);
          }
        }
      }

      draw();
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [draw]);

  // Resize + initial pan
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const dpr  = window.devicePixelRatio || 1;
      dprRef.current = dpr;
      const rect = canvas.getBoundingClientRect();
      canvas.width  = rect.width  * dpr;
      canvas.height = rect.height * dpr;
      ctxRef.current = canvas.getContext('2d');

      if (!initialized.current) {
        initialized.current = true;
        const sc = scaleRef.current;
        panRef.current = {
          x: rect.width  / 2 + (GRID_H * TW / 2) * sc * 0.42,
          y: rect.height * 0.08 + TH * sc,
        };
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  // Pan & zoom
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onDown = (e: MouseEvent) => {
      dragging.current = true;
      lastMouse.current = { x: e.clientX, y: e.clientY };
      canvas.style.cursor = 'grabbing';
    };
    const onMove = (e: MouseEvent) => {
      if (!dragging.current) return;
      panRef.current.x += e.clientX - lastMouse.current.x;
      panRef.current.y += e.clientY - lastMouse.current.y;
      lastMouse.current = { x: e.clientX, y: e.clientY };
    };
    const onUp = () => {
      dragging.current = false;
      canvas.style.cursor = 'grab';
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect   = canvas.getBoundingClientRect();
      const mx     = e.clientX - rect.left;
      const my     = e.clientY - rect.top;
      const factor = e.deltaY > 0 ? 0.9 : 1.1;
      const newSc  = Math.max(0.35, Math.min(3.5, scaleRef.current * factor));
      const ratio  = newSc / scaleRef.current;
      panRef.current.x = mx + (panRef.current.x - mx) * ratio;
      panRef.current.y = my + (panRef.current.y - my) * ratio;
      scaleRef.current = newSc;
    };
    const onDblClick = () => {
      const rect = canvas.getBoundingClientRect();
      scaleRef.current = 1.0;
      panRef.current = {
        x: rect.width  / 2 + (GRID_H * TW / 2) * 0.42,
        y: rect.height * 0.08 + TH,
      };
    };

    canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('dblclick', onDblClick);
    return () => {
      canvas.removeEventListener('mousedown', onDown);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('dblclick', onDblClick);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full block cursor-grab"
      style={{ touchAction: 'none' }}
    />
  );
}
