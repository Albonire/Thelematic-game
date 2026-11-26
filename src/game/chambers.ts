// ───────────────────────────────────────────────────────────────
//  HADES.NET · Motor geométrico de cámaras orgánicas con puentes,
//  nichos (alcoves) y abismos (chasms).
//  Módulo puro (sin dependencias de Phaser) para pruebas unitarias
//  y correspondencia exacta 1:1 entre colisión y terreno pintado.
// ───────────────────────────────────────────────────────────────
import type { BiomeId } from './art_env';

export interface Vec2 {
  x: number;
  y: number;
}

export interface ClearingOval {
  kind: 'ellipse';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot?: number;
}

export interface ClearingRBox {
  kind: 'rbox';
  cx: number;
  cy: number;
  hx: number;
  hy: number;
  r: number;
  rot?: number;
}

export type ClearingDef = ClearingOval | ClearingRBox;

export interface BridgeDef {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  halfW: number;
  style: 'stone' | 'plank' | 'causeway';
}

export interface ChasmDef {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot?: number;
}

export interface DoorAnchor {
  /** Posición del marco de la puerta sobre el borde norte */
  x: number;
  y: number;
  /** Punto caminable frente a la puerta (llegada / disparo de salida) */
  entryX: number;
  entryY: number;
}

export interface TorchAnchor {
  x: number;
  y: number;
  kind: 'brazier' | 'lantern';
  /** Radio aproximado de luz en pantalla (0.18..0.46) */
  radius?: number;
  intensity?: number;
  color?: number;
}

export interface BeamAnchor {
  /** Punto del mundo donde incide el haz volumétrico diagonal */
  x: number;
  y: number;
  /** Anchura normalizada del haz (0.04..0.14) */
  width: number;
  intensity: number;
}

export interface ChamberObst {
  x: number;
  y: number;
  r: number;
  key: string;
  scale?: number;
}

export interface ChamberDeco {
  key: string;
  x: number;
  y: number;
  scale?: number;
  flip?: boolean;
  lift?: number;
}

export interface ChamberHazard {
  type: 'vent' | 'miasma';
  x: number;
  y: number;
}

export interface ChamberShape {
  id: string;
  biome: BiomeId;
  layout: number;
  clearings: ClearingDef[];
  alcoves: ClearingOval[];
  bridges: BridgeDef[];
  chasms: ChasmDef[];
  /** Centro de los sellos tallados en el suelo */
  seals: { x: number; y: number; r: number; big: boolean }[];
  spawnPoint: Vec2;
  orbPoint: Vec2;
  bossPoint: Vec2;
  doors: Record<'E' | 'W', DoorAnchor>;
  torches: TorchAnchor[];
  beams: BeamAnchor[];
  obst: ChamberObst[];
  deco: ChamberDeco[];
  hazards: ChamberHazard[];
  potSpots: Vec2[];
  /** Límites aproximados en espacio mundo para muestreo rápido */
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

// ═════════════ Primitivas SDF (Signed Distance Field) ═════════════
// Convención: d < 0 dentro del área caminable, d == 0 en el borde, d > 0 en el abismo.

function rotPoint(x: number, y: number, cx: number, cy: number, rot = 0): Vec2 {
  const dx = x - cx;
  const dy = y - cy;
  if (!rot) return { x: dx, y: dy };
  const c = Math.cos(-rot);
  const s = Math.sin(-rot);
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}

/** SDF aproximada pero suave y monótona para una elipse centrada en (cx, cy). */
export function sdEllipse(x: number, y: number, cx: number, cy: number, rx: number, ry: number, rot = 0): number {
  const p = rotPoint(x, y, cx, cy, rot);
  const ux = p.x / rx;
  const uy = p.y / ry;
  const k0 = Math.hypot(ux, uy);
  if (k0 < 1e-5) return -Math.min(rx, ry);
  const gx = ux / rx;
  const gy = uy / ry;
  const k1 = Math.hypot(gx, gy) || 1;
  return (k0 * (k0 - 1)) / k1;
}

/** SDF exacta de rectángulo redondeado orientado. */
export function sdRoundedBox(x: number, y: number, cx: number, cy: number, hx: number, hy: number, r: number, rot = 0): number {
  const p = rotPoint(x, y, cx, cy, rot);
  const qx = Math.abs(p.x) - Math.max(1, hx - r);
  const qy = Math.abs(p.y) - Math.max(1, hy - r);
  const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return out + inside - r;
}

/** SDF exacta de cápsula / puente entre (x0, y0) y (x1, y1) con semiancho halfW. */
export function sdCapsule(x: number, y: number, x0: number, y0: number, x1: number, y1: number, halfW: number): number {
  const pax = x - x0;
  const pay = y - y0;
  const bax = x1 - x0;
  const bay = y1 - y0;
  const denom = bax * bax + bay * bay || 1;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / denom));
  return Math.hypot(pax - bax * h, pay - bay * h) - halfW;
}

/** Unión suave polinomial (da costas y curvas orgánicas entre claros y nichos). */
export function smin(a: number, b: number, k: number): number {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/** Sustracción suave para abismos interiores. */
export function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k);
}

function sdClearing(x: number, y: number, c: ClearingDef): number {
  if (c.kind === 'ellipse') return sdEllipse(x, y, c.cx, c.cy, c.rx, c.ry, c.rot);
  return sdRoundedBox(x, y, c.cx, c.cy, c.hx, c.hy, c.r, c.rot);
}

/**
 * Distancia firmada al área caminable de la cámara:
 *   < 0 : dentro del suelo caminable
 *   = 0 : borde exacto del acantilado / puente / abismo
 *   > 0 : fuera (vacío / abismo)
 */
export function signedDistanceToChamber(x: number, y: number, shape: ChamberShape): number {
  let d = 1e6;
  for (let i = 0; i < shape.clearings.length; i++) {
    const dc = sdClearing(x, y, shape.clearings[i]);
    d = i === 0 ? dc : smin(d, dc, 44);
  }
  for (let i = 0; i < shape.alcoves.length; i++) {
    const a = shape.alcoves[i];
    const da = sdEllipse(x, y, a.cx, a.cy, a.rx, a.ry, a.rot);
    d = smin(d, da, 32);
  }
  for (let i = 0; i < shape.bridges.length; i++) {
    const br = shape.bridges[i];
    const db = sdCapsule(x, y, br.x0, br.y0, br.x1, br.y1, br.halfW);
    d = smin(d, db, 18);
  }
  for (let i = 0; i < shape.chasms.length; i++) {
    const ch = shape.chasms[i];
    const dch = sdEllipse(x, y, ch.cx, ch.cy, ch.rx, ch.ry, ch.rot);
    d = smax(d, -dch, 16);
  }
  return d;
}

/** Comprueba si un punto con radio `margin` está por completo dentro del suelo caminable. */
export function isWalkable(x: number, y: number, shape: ChamberShape, margin = 0): boolean {
  return signedDistanceToChamber(x, y, shape) <= -margin;
}

/** Gradiente numérico unitario de la SDF (apunta hacia el exterior / abismo). */
export function chamberNormal(x: number, y: number, shape: ChamberShape): Vec2 {
  const e = 2.5;
  const gx = signedDistanceToChamber(x + e, y, shape) - signedDistanceToChamber(x - e, y, shape);
  const gy = signedDistanceToChamber(x, y + e, shape) - signedDistanceToChamber(x, y - e, shape);
  const len = Math.hypot(gx, gy);
  if (len < 1e-4) {
    // Fallback hacia el centro del claro más cercano
    const c0 = shape.clearings[0];
    const dx = x - c0.cx;
    const dy = y - c0.cy;
    const d = Math.hypot(dx, dy) || 1;
    return { x: dx / d, y: dy / d };
  }
  return { x: gx / len, y: gy / len };
}

/**
 * Resuelve la posición de una entidad para mantenerla dentro de la cámara con
 * deslizamiento suave a lo largo de acantilados curvos, puentes y nichos.
 */
export function clampToChamber(x: number, y: number, radius: number, shape: ChamberShape): Vec2 {
  let cx = x;
  let cy = y;
  const target = -Math.max(4, radius);
  for (let iter = 0; iter < 5; iter++) {
    const d = signedDistanceToChamber(cx, cy, shape);
    if (d <= target) return { x: cx, y: cy };
    const n = chamberNormal(cx, cy, shape);
    const push = (d - target) * 1.04;
    cx -= n.x * push;
    cy -= n.y * push;
  }
  if (signedDistanceToChamber(cx, cy, shape) <= target + 4) {
    return { x: cx, y: cy };
  }
  // Red de seguridad: proyectar suavemente hacia el claro más cercano
  let best = shape.spawnPoint;
  let bestD = Infinity;
  for (const cl of shape.clearings) {
    const dd = Math.hypot(cx - cl.cx, cy - cl.cy);
    if (dd < bestD) {
      bestD = dd;
      best = { x: cl.cx, y: cl.cy };
    }
  }
  for (let s = 0.25; s <= 1; s += 0.25) {
    const tx = cx + (best.x - cx) * s;
    const ty = cy + (best.y - cy) * s;
    if (signedDistanceToChamber(tx, ty, shape) <= target) return { x: tx, y: ty };
  }
  return { x: best.x, y: best.y };
}

/**
 * Muestrea un punto caminable aleatorio dentro de la cámara, respetando `margin`
 * al borde del abismo y un filtro opcional (distancia a jugador, obstáculos, enemigos).
 */
export function sampleWalkablePoint(
  shape: ChamberShape,
  margin: number,
  rng: () => number = Math.random,
  filter?: (x: number, y: number) => boolean,
  maxTries = 64,
): Vec2 {
  const { minX, minY, maxX, maxY } = shape.bounds;
  for (let i = 0; i < maxTries; i++) {
    const x = minX + rng() * (maxX - minX);
    const y = minY + rng() * (maxY - minY);
    if (!isWalkable(x, y, shape, margin)) continue;
    if (filter && !filter(x, y)) continue;
    return { x, y };
  }
  // Fallback determinista dentro de los claros principales
  for (const cl of shape.clearings) {
    if (isWalkable(cl.cx, cl.cy, shape, margin) && (!filter || filter(cl.cx, cl.cy))) {
      return { x: cl.cx, y: cl.cy };
    }
  }
  return { x: shape.orbPoint.x, y: shape.orbPoint.y };
}

// ═════════════ Cámaras orgánicas artesanales por bioma ═════════════
// Todas las coordenadas viven en el plano isométrico expandido [80..1420] × [80..1420],
// duplicando el espacio explorable con claros asimétricos, puentes, nichos y abismos.

export const CHAMBERS: Record<BiomeId, ChamberShape[]> = {
  erebus: [
    // ── EREBO 0 · Claro de los Caídos (Dos claros lunares + puente principal + 2 nichos) ──
    {
      id: 'erebus_0',
      biome: 'erebus',
      layout: 0,
      clearings: [
        // Claro de entrada (noroeste)
        { kind: 'ellipse', cx: 390, cy: 400, rx: 280, ry: 255, rot: -0.22 },
        // Gran claro ritual (sureste)
        { kind: 'ellipse', cx: 970, cy: 840, rx: 350, ry: 300, rot: 0.18 },
      ],
      alcoves: [
        // Nicho de altar noreste (bajo la puerta E)
        { kind: 'ellipse', cx: 880, cy: 270, rx: 165, ry: 140, rot: 0.1 },
        // Mirador suroeste sobre el abismo
        { kind: 'ellipse', cx: 410, cy: 960, rx: 160, ry: 145, rot: -0.15 },
      ],
      bridges: [
        // Puente monumental diagonal entre claro de entrada y gran claro
        { x0: 540, y0: 520, x1: 770, y1: 700, halfW: 92, style: 'stone' },
        // Pasarela de piedra al nicho noreste
        { x0: 920, y0: 610, x1: 885, y1: 355, halfW: 72, style: 'stone' },
        // Puente hacia el mirador suroeste
        { x0: 400, y0: 590, x1: 410, y1: 850, halfW: 66, style: 'stone' },
      ],
      chasms: [],
      seals: [
        { x: 970, y: 840, r: 210, big: true },
        { x: 390, y: 400, r: 105, big: false },
        { x: 880, y: 270, r: 62, big: false },
      ],
      spawnPoint: { x: 355, y: 395 },
      orbPoint: { x: 970, y: 840 },
      bossPoint: { x: 970, y: 840 },
      doors: {
        E: { x: 880, y: 140, entryX: 880, entryY: 220 },
        W: { x: 132, y: 405, entryX: 215, entryY: 405 },
      },
      torches: [
        { x: 265, y: 280, kind: 'brazier', radius: 0.34, intensity: 1.08 },
        { x: 525, y: 435, kind: 'brazier', radius: 0.32, intensity: 1.02 },
        { x: 750, y: 615, kind: 'brazier', radius: 0.34, intensity: 1.08 },
        { x: 1170, y: 720, kind: 'brazier', radius: 0.35, intensity: 1.12 },
        { x: 850, y: 1030, kind: 'brazier', radius: 0.32, intensity: 1.0 },
        { x: 805, y: 230, kind: 'lantern', radius: 0.3, intensity: 0.95 },
        { x: 400, y: 980, kind: 'brazier', radius: 0.31, intensity: 0.98 },
      ],
      beams: [
        { x: 390, y: 400, width: 0.085, intensity: 0.95 },
        { x: 660, y: 615, width: 0.075, intensity: 0.85 },
        { x: 970, y: 840, width: 0.105, intensity: 1.05 },
        { x: 880, y: 270, width: 0.07, intensity: 0.8 },
      ],
      obst: [
        { x: 475, y: 275, r: 36, key: 'tree' },
        { x: 1085, y: 950, r: 38, key: 'tree' },
        { x: 825, y: 905, r: 34, key: 'column' },
      ],
      deco: [
        { key: 'casket', x: 255, y: 505 },
        { key: 'casket', x: 965, y: 225, flip: true },
        { key: 'shrooms', x: 335, y: 265 },
        { key: 'shrooms', x: 1120, y: 685 },
        { key: 'shrooms', x: 350, y: 905 },
        { key: 'shrooms', x: 760, y: 780 },
        { key: 'brazier', x: 265, y: 280 },
        { key: 'brazier', x: 525, y: 435 },
        { key: 'brazier', x: 750, y: 615 },
        { key: 'brazier', x: 1170, y: 720 },
        { key: 'brazier', x: 850, y: 1030 },
        { key: 'brazier', x: 400, y: 980 },
        { key: 'column', x: 1190, y: 855 },
        { key: 'casket', x: 465, y: 1020 },
      ],
      hazards: [],
      potSpots: [
        { x: 285, y: 445 },
        { x: 445, y: 965 },
        { x: 845, y: 285 },
        { x: 1125, y: 760 },
        { x: 925, y: 1015 },
        { x: 640, y: 600 },
      ],
      bounds: { minX: 140, minY: 160, maxX: 1320, maxY: 1160 },
    },

    // ── EREBO 1 · Senda de las Lamparillas (Anillo creciente en torno a abismo central) ──
    {
      id: 'erebus_1',
      biome: 'erebus',
      layout: 1,
      clearings: [
        // Claro norte
        { kind: 'ellipse', cx: 520, cy: 360, rx: 300, ry: 225, rot: -0.1 },
        // Claro este
        { kind: 'ellipse', cx: 1040, cy: 620, rx: 270, ry: 275, rot: 0.15 },
        // Claro sur
        { kind: 'ellipse', cx: 640, cy: 990, rx: 325, ry: 225, rot: 0.08 },
      ],
      alcoves: [
        // Nicho de faroles oeste
        { kind: 'ellipse', cx: 285, cy: 730, rx: 145, ry: 155, rot: 0.1 },
        // Nicho noreste
        { kind: 'ellipse', cx: 990, cy: 280, rx: 140, ry: 130, rot: -0.1 },
      ],
      bridges: [
        { x0: 710, y0: 410, x1: 910, y1: 495, halfW: 82, style: 'stone' },
        { x0: 935, y0: 795, x1: 795, y1: 925, halfW: 86, style: 'stone' },
        { x0: 365, y0: 490, x1: 310, y1: 640, halfW: 72, style: 'stone' },
        { x0: 345, y0: 810, x1: 480, y1: 925, halfW: 72, style: 'stone' },
        { x0: 1015, y0: 440, x1: 995, y1: 350, halfW: 66, style: 'stone' },
      ],
      chasms: [
        // Profundo pozo abisal en el corazón de la cámara
        { cx: 670, cy: 665, rx: 145, ry: 125, rot: 0.25 },
      ],
      seals: [
        { x: 520, y: 360, r: 120, big: false },
        { x: 1040, y: 620, r: 145, big: true },
        { x: 640, y: 990, r: 130, big: false },
      ],
      spawnPoint: { x: 455, y: 365 },
      orbPoint: { x: 1020, y: 620 },
      bossPoint: { x: 1020, y: 620 },
      doors: {
        E: { x: 990, y: 162, entryX: 990, entryY: 235 },
        W: { x: 245, y: 365, entryX: 325, entryY: 365 },
      },
      torches: [
        { x: 375, y: 270, kind: 'brazier', radius: 0.34, intensity: 1.08 },
        { x: 690, y: 355, kind: 'brazier', radius: 0.33, intensity: 1.02 },
        { x: 955, y: 240, kind: 'lantern', radius: 0.3, intensity: 0.96 },
        { x: 1190, y: 600, kind: 'brazier', radius: 0.35, intensity: 1.12 },
        { x: 865, y: 945, kind: 'brazier', radius: 0.33, intensity: 1.05 },
        { x: 470, y: 1030, kind: 'brazier', radius: 0.33, intensity: 1.02 },
        { x: 245, y: 730, kind: 'brazier', radius: 0.32, intensity: 1.04 },
      ],
      beams: [
        { x: 520, y: 360, width: 0.085, intensity: 0.95 },
        { x: 1040, y: 620, width: 0.1, intensity: 1.05 },
        { x: 640, y: 990, width: 0.09, intensity: 0.92 },
        { x: 285, y: 730, width: 0.068, intensity: 0.8 },
      ],
      obst: [
        { x: 605, y: 285, r: 36, key: 'tree' },
        { x: 1125, y: 725, r: 36, key: 'tree' },
        { x: 660, y: 1055, r: 36, key: 'tree' },
      ],
      deco: [
        { key: 'casket', x: 245, y: 670 },
        { key: 'casket', x: 1065, y: 245, flip: true },
        { key: 'column', x: 1170, y: 495 },
        { key: 'column', x: 520, y: 1080 },
        { key: 'brazier', x: 375, y: 270 },
        { key: 'brazier', x: 690, y: 355 },
        { key: 'brazier', x: 1190, y: 600 },
        { key: 'brazier', x: 865, y: 945 },
        { key: 'brazier', x: 470, y: 1030 },
        { key: 'brazier', x: 245, y: 730 },
        { key: 'shrooms', x: 420, y: 445 },
        { key: 'shrooms', x: 965, y: 525 },
        { key: 'shrooms', x: 750, y: 955 },
      ],
      hazards: [],
      potSpots: [
        { x: 300, y: 745 },
        { x: 965, y: 295 },
        { x: 1140, y: 540 },
        { x: 730, y: 1020 },
        { x: 520, y: 970 },
        { x: 560, y: 430 },
      ],
      bounds: { minX: 155, minY: 165, maxX: 1300, maxY: 1210 },
    },
  ],

  oceanus: [
    // ── OCÉANO 0 · Cubierta del Leviatán (Dos cubiertas fracturadas + pasarelas de madera + muelle) ──
    {
      id: 'oceanus_0',
      biome: 'oceanus',
      layout: 0,
      clearings: [
        // Cubierta de popa (entrada oeste)
        { kind: 'rbox', cx: 430, cy: 470, hx: 265, hy: 220, r: 78, rot: -0.06 },
        // Cubierta principal anegada (sureste)
        { kind: 'rbox', cx: 990, cy: 790, hx: 310, hy: 265, r: 84, rot: 0.05 },
      ],
      alcoves: [
        // Muelle de vigía (noreste, puerta E)
        { kind: 'ellipse', cx: 980, cy: 295, rx: 165, ry: 135, rot: 0.08 },
        // Espigón de contrabando (suroeste)
        { kind: 'ellipse', cx: 480, cy: 980, rx: 165, ry: 135, rot: -0.1 },
      ],
      bridges: [
        // Dos pasarelas de tablones sobre aguas abisales
        { x0: 615, y0: 470, x1: 810, y1: 620, halfW: 78, style: 'plank' },
        { x0: 540, y0: 610, x1: 775, y1: 790, halfW: 68, style: 'plank' },
        // Pasarela hacia el muelle noreste
        { x0: 985, y0: 570, x1: 980, y1: 380, halfW: 72, style: 'plank' },
        // Pasarela al espigón suroeste
        { x0: 690, y0: 895, x1: 580, y1: 955, halfW: 68, style: 'plank' },
      ],
      chasms: [],
      seals: [
        { x: 990, y: 790, r: 195, big: true },
        { x: 430, y: 470, r: 110, big: false },
      ],
      spawnPoint: { x: 375, y: 465 },
      orbPoint: { x: 990, y: 790 },
      bossPoint: { x: 990, y: 790 },
      doors: {
        E: { x: 980, y: 170, entryX: 980, entryY: 245 },
        W: { x: 180, y: 470, entryX: 255, entryY: 470 },
      },
      torches: [
        { x: 295, y: 345, kind: 'lantern', radius: 0.34, intensity: 1.08, color: 0x4ef2be },
        { x: 590, y: 420, kind: 'lantern', radius: 0.32, intensity: 1.04, color: 0x4ef2be },
        { x: 785, y: 610, kind: 'brazier', radius: 0.35, intensity: 1.12, color: 0x58f5c8 },
        { x: 1185, y: 690, kind: 'brazier', radius: 0.35, intensity: 1.12, color: 0x4be8b8 },
        { x: 965, y: 985, kind: 'lantern', radius: 0.33, intensity: 1.04, color: 0x4ef2be },
        { x: 910, y: 245, kind: 'lantern', radius: 0.31, intensity: 0.98, color: 0x58f5c8 },
        { x: 455, y: 980, kind: 'brazier', radius: 0.32, intensity: 1.02, color: 0x58f5c8 },
      ],
      beams: [
        { x: 430, y: 470, width: 0.088, intensity: 0.98 },
        { x: 705, y: 610, width: 0.072, intensity: 0.88 },
        { x: 990, y: 790, width: 0.11, intensity: 1.1 },
        { x: 980, y: 295, width: 0.074, intensity: 0.84 },
      ],
      obst: [
        { x: 470, y: 345, r: 32, key: 'pillar' },
        { x: 890, y: 695, r: 32, key: 'pillar' },
        { x: 1105, y: 880, r: 32, key: 'pillar' },
      ],
      deco: [
        { key: 'gold', x: 265, y: 320, scale: 1.05 },
        { key: 'barrel', x: 245, y: 575 },
        { key: 'barrel', x: 280, y: 605, scale: 0.92 },
        { key: 'crate', x: 540, y: 315 },
        { key: 'crate', x: 540, y: 315, lift: 44 },
        { key: 'wheel', x: 1055, y: 245, scale: 1.05 },
        { key: 'gold', x: 425, y: 945, scale: 1.0 },
        { key: 'bag', x: 1215, y: 760 },
        { key: 'barrel', x: 1185, y: 940 },
        { key: 'crate', x: 840, y: 970 },
        { key: 'brazier', x: 785, y: 610 },
        { key: 'brazier', x: 1185, y: 690 },
        { key: 'brazier', x: 455, y: 980 },
      ],
      hazards: [
        { type: 'vent', x: 990, y: 790 },
        { type: 'vent', x: 460, y: 530 },
        { type: 'vent', x: 1080, y: 690 },
      ],
      potSpots: [
        { x: 310, y: 560 },
        { x: 505, y: 995 },
        { x: 925, y: 300 },
        { x: 1140, y: 640 },
        { x: 890, y: 935 },
        { x: 1145, y: 800 },
      ],
      bounds: { minX: 160, minY: 165, maxX: 1320, maxY: 1140 },
    },

    // ── OCÉANO 1 · Bodega Anegada (Doble casco con brecha abisal central + pasarelas) ──
    {
      id: 'oceanus_1',
      biome: 'oceanus',
      layout: 1,
      clearings: [
        { kind: 'rbox', cx: 740, cy: 675, hx: 485, hy: 375, r: 125, rot: -0.08 },
      ],
      alcoves: [
        { kind: 'ellipse', cx: 920, cy: 250, rx: 155, ry: 125, rot: 0.05 },
        { kind: 'ellipse', cx: 245, cy: 590, rx: 145, ry: 155, rot: -0.05 },
        { kind: 'ellipse', cx: 1200, cy: 845, rx: 150, ry: 145, rot: 0.1 },
      ],
      bridges: [
        { x0: 900, y0: 420, x1: 915, y1: 310, halfW: 76, style: 'plank' },
        { x0: 615, y0: 675, x1: 875, y1: 675, halfW: 66, style: 'plank' },
      ],
      chasms: [
        { cx: 740, cy: 515, rx: 145, ry: 85, rot: -0.08 },
        { cx: 740, cy: 845, rx: 145, ry: 85, rot: -0.08 },
      ],
      seals: [
        { x: 465, y: 675, r: 125, big: false },
        { x: 1010, y: 675, r: 135, big: true },
      ],
      spawnPoint: { x: 350, y: 610 },
      orbPoint: { x: 1010, y: 675 },
      bossPoint: { x: 1010, y: 675 },
      doors: {
        E: { x: 920, y: 138, entryX: 920, entryY: 215 },
        W: { x: 122, y: 590, entryX: 205, entryY: 590 },
      },
      torches: [
        { x: 255, y: 510, kind: 'lantern', radius: 0.34, intensity: 1.06, color: 0x4ef2be },
        { x: 525, y: 470, kind: 'brazier', radius: 0.34, intensity: 1.08, color: 0x58f5c8 },
        { x: 525, y: 875, kind: 'brazier', radius: 0.33, intensity: 1.06, color: 0x4be8b8 },
        { x: 965, y: 475, kind: 'brazier', radius: 0.34, intensity: 1.1, color: 0x58f5c8 },
        { x: 965, y: 875, kind: 'brazier', radius: 0.34, intensity: 1.1, color: 0x4be8b8 },
        { x: 1220, y: 830, kind: 'brazier', radius: 0.33, intensity: 1.05, color: 0x4ef2be },
        { x: 870, y: 215, kind: 'lantern', radius: 0.3, intensity: 0.98, color: 0x58f5c8 },
      ],
      beams: [
        { x: 455, y: 675, width: 0.095, intensity: 1.0 },
        { x: 745, y: 675, width: 0.075, intensity: 0.92 },
        { x: 1015, y: 675, width: 0.105, intensity: 1.08 },
        { x: 920, y: 255, width: 0.072, intensity: 0.84 },
      ],
      obst: [
        { x: 470, y: 520, r: 32, key: 'pillar' },
        { x: 475, y: 815, r: 32, key: 'pillar' },
        { x: 1055, y: 560, r: 32, key: 'pillar' },
      ],
      deco: [
        { key: 'crate', x: 370, y: 385 },
        { key: 'crate', x: 370, y: 385, lift: 44 },
        { key: 'gold', x: 1210, y: 895, scale: 1.1 },
        { key: 'barrel', x: 390, y: 940 },
        { key: 'barrel', x: 435, y: 965, scale: 0.92 },
        { key: 'wheel', x: 995, y: 225 },
        { key: 'bag', x: 1125, y: 470 },
        { key: 'brazier', x: 525, y: 470 },
        { key: 'brazier', x: 525, y: 875 },
        { key: 'brazier', x: 965, y: 475 },
        { key: 'brazier', x: 965, y: 875 },
        { key: 'brazier', x: 1220, y: 830 },
      ],
      hazards: [
        { type: 'vent', x: 560, y: 675 },
        { type: 'vent', x: 930, y: 675 },
        { type: 'vent', x: 1060, y: 835 },
      ],
      potSpots: [
        { x: 255, y: 660 },
        { x: 430, y: 430 },
        { x: 955, y: 280 },
        { x: 1165, y: 785 },
        { x: 1050, y: 940 },
        { x: 460, y: 905 },
      ],
      bounds: { minX: 115, minY: 135, maxX: 1355, maxY: 1080 },
    },

    // ── OCÉANO 2 · Camarote del Capitán Náufrago (Gran alcázar esculpido de jefe) ──
    {
      id: 'oceanus_2',
      biome: 'oceanus',
      layout: 2,
      clearings: [
        { kind: 'ellipse', cx: 740, cy: 710, rx: 470, ry: 420, rot: 0.04 },
      ],
      alcoves: [
        { kind: 'ellipse', cx: 740, cy: 255, rx: 175, ry: 130 },
        { kind: 'ellipse', cx: 255, cy: 710, rx: 145, ry: 165 },
        { kind: 'ellipse', cx: 1220, cy: 710, rx: 145, ry: 165 },
      ],
      bridges: [],
      chasms: [],
      seals: [{ x: 740, y: 710, r: 260, big: true }],
      spawnPoint: { x: 430, y: 520 },
      orbPoint: { x: 740, y: 710 },
      bossPoint: { x: 870, y: 760 },
      doors: {
        E: { x: 740, y: 140, entryX: 740, entryY: 225 },
        W: { x: 132, y: 710, entryX: 220, entryY: 710 },
      },
      torches: [
        { x: 440, y: 430, kind: 'brazier', radius: 0.36, intensity: 1.12, color: 0x4ef2be },
        { x: 1040, y: 430, kind: 'brazier', radius: 0.36, intensity: 1.12, color: 0x4ef2be },
        { x: 440, y: 980, kind: 'brazier', radius: 0.36, intensity: 1.12, color: 0x58f5c8 },
        { x: 1040, y: 980, kind: 'brazier', radius: 0.36, intensity: 1.12, color: 0x58f5c8 },
        { x: 740, y: 245, kind: 'lantern', radius: 0.33, intensity: 1.05, color: 0x4be8b8 },
        { x: 240, y: 710, kind: 'brazier', radius: 0.34, intensity: 1.06, color: 0x4ef2be },
        { x: 1235, y: 710, kind: 'brazier', radius: 0.34, intensity: 1.06, color: 0x4ef2be },
      ],
      beams: [
        { x: 740, y: 710, width: 0.12, intensity: 1.15 },
        { x: 480, y: 540, width: 0.08, intensity: 0.9 },
        { x: 1000, y: 860, width: 0.085, intensity: 0.92 },
      ],
      obst: [
        { x: 525, y: 525, r: 34, key: 'pillar' },
        { x: 955, y: 895, r: 34, key: 'pillar' },
      ],
      deco: [
        { key: 'gold', x: 660, y: 230, scale: 1.15 },
        { key: 'gold', x: 820, y: 230, scale: 1.15, flip: true },
        { key: 'wheel', x: 1230, y: 635, scale: 1.1 },
        { key: 'barrel', x: 245, y: 635 },
        { key: 'crate', x: 1140, y: 930 },
        { key: 'crate', x: 1140, y: 930, lift: 44 },
        { key: 'brazier', x: 440, y: 430 },
        { key: 'brazier', x: 1040, y: 430 },
        { key: 'brazier', x: 440, y: 980 },
        { key: 'brazier', x: 1040, y: 980 },
        { key: 'brazier', x: 240, y: 710 },
        { key: 'brazier', x: 1235, y: 710 },
      ],
      hazards: [
        { type: 'vent', x: 740, y: 470 },
        { type: 'vent', x: 500, y: 710 },
        { type: 'vent', x: 740, y: 950 },
        { type: 'vent', x: 980, y: 710 },
      ],
      potSpots: [
        { x: 265, y: 775 },
        { x: 1215, y: 775 },
        { x: 675, y: 295 },
        { x: 805, y: 295 },
        { x: 515, y: 1000 },
        { x: 965, y: 1000 },
      ],
      bounds: { minX: 130, minY: 140, maxX: 1365, maxY: 1140 },
    },
  ],

  fields: [
    // ── CAMPOS 0 · Pradera de los Asfódelos (Terrazas serpenteantes + nichos de cripta) ──
    {
      id: 'fields_0',
      biome: 'fields',
      layout: 0,
      clearings: [
        { kind: 'ellipse', cx: 365, cy: 465, rx: 255, ry: 235, rot: -0.18 },
        { kind: 'ellipse', cx: 770, cy: 710, rx: 290, ry: 255, rot: 0.12 },
        { kind: 'ellipse', cx: 1125, cy: 910, rx: 235, ry: 215, rot: -0.1 },
      ],
      alcoves: [
        // Nicho de tumbas noreste
        { kind: 'ellipse', cx: 830, cy: 280, rx: 160, ry: 135, rot: 0.08 },
        // Nicho de sauce al sur
        { kind: 'ellipse', cx: 485, cy: 1015, rx: 155, ry: 135, rot: -0.14 },
      ],
      bridges: [
        { x0: 510, y0: 550, x1: 630, y1: 635, halfW: 92, style: 'causeway' },
        { x0: 930, y0: 805, x1: 1015, y1: 855, halfW: 86, style: 'causeway' },
        { x0: 805, y0: 505, x1: 825, y1: 365, halfW: 72, style: 'stone' },
        { x0: 620, y0: 860, x1: 540, y1: 955, halfW: 68, style: 'causeway' },
      ],
      chasms: [],
      seals: [
        { x: 770, y: 710, r: 190, big: true },
        { x: 365, y: 465, r: 100, big: false },
        { x: 1125, y: 910, r: 95, big: false },
      ],
      spawnPoint: { x: 335, y: 465 },
      orbPoint: { x: 770, y: 710 },
      bossPoint: { x: 770, y: 710 },
      doors: {
        E: { x: 830, y: 155, entryX: 830, entryY: 235 },
        W: { x: 135, y: 465, entryX: 215, entryY: 465 },
      },
      torches: [
        { x: 255, y: 360, kind: 'brazier', radius: 0.35, intensity: 1.12, color: 0xff8e36 },
        { x: 540, y: 505, kind: 'brazier', radius: 0.34, intensity: 1.08, color: 0xff8e36 },
        { x: 755, y: 235, kind: 'brazier', radius: 0.32, intensity: 1.02, color: 0xff9a42 },
        { x: 960, y: 650, kind: 'brazier', radius: 0.35, intensity: 1.12, color: 0xff8e36 },
        { x: 1210, y: 900, kind: 'brazier', radius: 0.35, intensity: 1.14, color: 0xff8830 },
        { x: 470, y: 1025, kind: 'brazier', radius: 0.33, intensity: 1.06, color: 0xff9238 },
      ],
      beams: [
        { x: 365, y: 465, width: 0.085, intensity: 0.94 },
        { x: 770, y: 710, width: 0.11, intensity: 1.08 },
        { x: 1125, y: 910, width: 0.09, intensity: 0.96 },
        { x: 830, y: 280, width: 0.072, intensity: 0.85 },
      ],
      obst: [
        { x: 430, y: 350, r: 34, key: 'thorn' },
        { x: 865, y: 810, r: 36, key: 'thorn' },
        { x: 1095, y: 810, r: 30, key: 'deadtree' },
      ],
      deco: [
        { key: 'grave0', x: 230, y: 530 },
        { key: 'grave1', x: 270, y: 565 },
        { key: 'grave0', x: 900, y: 245 },
        { key: 'grave1', x: 925, y: 285 },
        { key: 'urnprop', x: 675, y: 565 },
        { key: 'urnprop', x: 1195, y: 990 },
        { key: 'deadtree', x: 525, y: 1065 },
        { key: 'column', x: 985, y: 995 },
        { key: 'brazier', x: 255, y: 360 },
        { key: 'brazier', x: 540, y: 505 },
        { key: 'brazier', x: 755, y: 235 },
        { key: 'brazier', x: 960, y: 650 },
        { key: 'brazier', x: 1210, y: 900 },
        { key: 'brazier', x: 470, y: 1025 },
      ],
      hazards: [
        { type: 'miasma', x: 745, y: 665 },
        { type: 'miasma', x: 1090, y: 940 },
      ],
      potSpots: [
        { x: 285, y: 520 },
        { x: 855, y: 300 },
        { x: 495, y: 985 },
        { x: 705, y: 825 },
        { x: 1175, y: 845 },
        { x: 1040, y: 970 },
      ],
      bounds: { minX: 130, minY: 155, maxX: 1360, maxY: 1150 },
    },

    // ── CAMPOS 1 · Cementerio de los Sin Nombre (Dos islas funerarias + puente doble) ──
    {
      id: 'fields_1',
      biome: 'fields',
      layout: 1,
      clearings: [
        { kind: 'ellipse', cx: 420, cy: 640, rx: 280, ry: 315, rot: -0.08 },
        { kind: 'ellipse', cx: 1055, cy: 710, rx: 295, ry: 320, rot: 0.08 },
      ],
      alcoves: [
        { kind: 'ellipse', cx: 995, cy: 270, rx: 155, ry: 130 },
        { kind: 'ellipse', cx: 430, cy: 255, rx: 145, ry: 125 },
      ],
      bridges: [
        // Puente central de piedra sobre la grieta
        { x0: 640, y0: 685, x1: 825, y1: 695, halfW: 88, style: 'stone' },
        // Sendero elevado norte entre ambos nichos
        { x0: 540, y0: 325, x1: 885, y1: 325, halfW: 62, style: 'stone' },
        // Enlaces verticales hacia los nichos norte
        { x0: 425, y0: 425, x1: 430, y1: 325, halfW: 72, style: 'causeway' },
        { x0: 1010, y0: 455, x1: 995, y1: 345, halfW: 72, style: 'causeway' },
      ],
      chasms: [],
      seals: [
        { x: 420, y: 640, r: 145, big: false },
        { x: 1055, y: 710, r: 190, big: true },
      ],
      spawnPoint: { x: 350, y: 640 },
      orbPoint: { x: 1055, y: 710 },
      bossPoint: { x: 1055, y: 710 },
      doors: {
        E: { x: 995, y: 150, entryX: 995, entryY: 230 },
        W: { x: 165, y: 640, entryX: 245, entryY: 640 },
      },
      torches: [
        { x: 265, y: 505, kind: 'brazier', radius: 0.35, intensity: 1.1, color: 0xff8e36 },
        { x: 585, y: 600, kind: 'brazier', radius: 0.34, intensity: 1.08, color: 0xff8e36 },
        { x: 870, y: 615, kind: 'brazier', radius: 0.35, intensity: 1.1, color: 0xff8e36 },
        { x: 1210, y: 705, kind: 'brazier', radius: 0.35, intensity: 1.12, color: 0xff8830 },
        { x: 430, y: 885, kind: 'brazier', radius: 0.34, intensity: 1.06, color: 0xff9238 },
        { x: 715, y: 315, kind: 'brazier', radius: 0.32, intensity: 1.02, color: 0xff9a42 },
        { x: 1040, y: 950, kind: 'brazier', radius: 0.34, intensity: 1.08, color: 0xff8e36 },
      ],
      beams: [
        { x: 420, y: 640, width: 0.095, intensity: 0.98 },
        { x: 735, y: 690, width: 0.08, intensity: 0.92 },
        { x: 1055, y: 710, width: 0.11, intensity: 1.08 },
        { x: 715, y: 325, width: 0.072, intensity: 0.85 },
      ],
      obst: [
        { x: 455, y: 560, r: 34, key: 'thorn' },
        { x: 1030, y: 615, r: 32, key: 'deadtree' },
        { x: 1125, y: 830, r: 36, key: 'thorn' },
      ],
      deco: [
        { key: 'grave0', x: 320, y: 420 },
        { key: 'grave1', x: 370, y: 430 },
        { key: 'grave0', x: 315, y: 825 },
        { key: 'grave1', x: 365, y: 855 },
        { key: 'grave0', x: 1170, y: 550 },
        { key: 'grave1', x: 1215, y: 585 },
        { key: 'column', x: 935, y: 235 },
        { key: 'column', x: 365, y: 235 },
        { key: 'urnprop', x: 1140, y: 920 },
        { key: 'brazier', x: 265, y: 505 },
        { key: 'brazier', x: 585, y: 600 },
        { key: 'brazier', x: 870, y: 615 },
        { key: 'brazier', x: 1210, y: 705 },
        { key: 'brazier', x: 430, y: 885 },
        { key: 'brazier', x: 715, y: 315 },
        { key: 'brazier', x: 1040, y: 950 },
      ],
      hazards: [
        { type: 'miasma', x: 410, y: 735 },
        { type: 'miasma', x: 1070, y: 760 },
      ],
      potSpots: [
        { x: 430, y: 275 },
        { x: 980, y: 280 },
        { x: 290, y: 720 },
        { x: 525, y: 825 },
        { x: 1185, y: 635 },
        { x: 960, y: 905 },
      ],
      bounds: { minX: 155, minY: 145, maxX: 1350, maxY: 1040 },
    },

    // ── CAMPOS 2 · Altar del Lamento (Santuario final esculpido con 3 nichos rituales) ──
    {
      id: 'fields_2',
      biome: 'fields',
      layout: 2,
      clearings: [
        { kind: 'ellipse', cx: 740, cy: 715, rx: 470, ry: 420 },
      ],
      alcoves: [
        { kind: 'ellipse', cx: 740, cy: 255, rx: 170, ry: 130 },
        { kind: 'ellipse', cx: 255, cy: 715, rx: 145, ry: 165 },
        { kind: 'ellipse', cx: 1225, cy: 715, rx: 145, ry: 165 },
      ],
      bridges: [],
      chasms: [],
      seals: [
        { x: 740, y: 715, r: 270, big: true },
        { x: 740, y: 270, r: 75, big: false },
      ],
      spawnPoint: { x: 425, y: 525 },
      orbPoint: { x: 740, y: 715 },
      bossPoint: { x: 870, y: 775 },
      doors: {
        E: { x: 740, y: 140, entryX: 740, entryY: 225 },
        W: { x: 130, y: 715, entryX: 215, entryY: 715 },
      },
      torches: [
        { x: 430, y: 435, kind: 'brazier', radius: 0.36, intensity: 1.14, color: 0xff8c34 },
        { x: 1050, y: 435, kind: 'brazier', radius: 0.36, intensity: 1.14, color: 0xff8c34 },
        { x: 430, y: 985, kind: 'brazier', radius: 0.36, intensity: 1.14, color: 0xff8c34 },
        { x: 1050, y: 985, kind: 'brazier', radius: 0.36, intensity: 1.14, color: 0xff8c34 },
        { x: 740, y: 245, kind: 'brazier', radius: 0.34, intensity: 1.08, color: 0xff9a42 },
        { x: 240, y: 715, kind: 'brazier', radius: 0.34, intensity: 1.08, color: 0xff8e36 },
        { x: 1240, y: 715, kind: 'brazier', radius: 0.34, intensity: 1.08, color: 0xff8e36 },
      ],
      beams: [
        { x: 740, y: 715, width: 0.125, intensity: 1.15 },
        { x: 470, y: 540, width: 0.082, intensity: 0.92 },
        { x: 1010, y: 880, width: 0.085, intensity: 0.94 },
      ],
      obst: [
        { x: 520, y: 530, r: 34, key: 'thorn' },
        { x: 960, y: 900, r: 34, key: 'thorn' },
      ],
      deco: [
        { key: 'grave0', x: 640, y: 225 },
        { key: 'grave1', x: 840, y: 225 },
        { key: 'deadtree', x: 245, y: 635 },
        { key: 'deadtree', x: 1235, y: 635 },
        { key: 'column', x: 485, y: 1020 },
        { key: 'column', x: 995, y: 1020 },
        { key: 'urnprop', x: 1220, y: 790 },
        { key: 'brazier', x: 430, y: 435 },
        { key: 'brazier', x: 1050, y: 435 },
        { key: 'brazier', x: 430, y: 985 },
        { key: 'brazier', x: 1050, y: 985 },
        { key: 'brazier', x: 740, y: 245 },
        { key: 'brazier', x: 240, y: 715 },
        { key: 'brazier', x: 1240, y: 715 },
      ],
      hazards: [
        { type: 'miasma', x: 740, y: 480 },
        { type: 'miasma', x: 740, y: 945 },
      ],
      potSpots: [
        { x: 265, y: 775 },
        { x: 1215, y: 775 },
        { x: 675, y: 295 },
        { x: 805, y: 295 },
        { x: 535, y: 985 },
        { x: 945, y: 985 },
      ],
      bounds: { minX: 125, minY: 140, maxX: 1370, maxY: 1140 },
    },
  ],
};

export function getChamber(biome: BiomeId, layout: number): ChamberShape {
  const list = CHAMBERS[biome];
  return list[Math.max(0, Math.min(list.length - 1, layout))];
}
