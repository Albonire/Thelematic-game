import Phaser from 'phaser';

export const INK = '#05060a';
export const INK_WARM = '#0a0706';

export function rngf(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function mkCanvas(w: number, h: number, scale = 1) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * scale);
  c.height = Math.ceil(h * scale);
  const ctx = c.getContext('2d')!;
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return { c, ctx };
}

export function reg(scene: Phaser.Scene, key: string, c: HTMLCanvasElement) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, c);
}

export function fillStroke(ctx: CanvasRenderingContext2D, fill: string | CanvasGradient, stroke = INK, lw = 2.5) {
  ctx.fillStyle = fill;
  ctx.fill();
  if (lw > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

export function lgrad(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}

export function rgrad(ctx: CanvasRenderingContext2D, x: number, y: number, r0: number, r1: number, stops: [number, string][]) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}

export function ell(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
}

export function poly(ctx: CanvasRenderingContext2D, pts: number[][], close = true) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  if (close) ctx.closePath();
}

export function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// ═════════════ Utilidades de color e integración isométrica ═════════════

export function parseHex(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha))})`;
}

export function mixHex(a: string, b: string, t: number): string {
  const k = Math.max(0, Math.min(1, t));
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  const r = Math.round(ar + (br - ar) * k);
  const g = Math.round(ag + (bg - ag) * k);
  const bl = Math.round(ab + (bb - ab) * k);
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}

export interface IsoShadowSpec {
  castDx: number;
  castDy: number;
  castRx: number;
  castRy: number;
  castRot: number;
  aoRx: number;
  aoRy: number;
}

/**
 * Calcula los parámetros de sombra proyectada 2:1 unificada (luz clave arriba-izquierda)
 * más la oclusión de contacto (AO) bajo la base para anclar objetos y personajes al plano.
 */
export function isoShadowParams(rx: number, ry: number, castLen = 0.72): IsoShadowSpec {
  const safeRx = Math.max(2, rx);
  const safeRy = Math.max(1, ry);
  const len = Math.max(0, castLen);
  return {
    castDx: safeRx * 0.42 * len,
    castDy: safeRy * 0.36 * len,
    castRx: safeRx * (1.1 + 0.32 * len),
    castRy: safeRy * (1.02 + 0.16 * len),
    castRot: 0.22,
    aoRx: safeRx * 0.88,
    aoRy: safeRy * 0.82,
  };
}

/** Sombra isométrica bicapa: proyección direccional suave + oclusión de contacto densa */
export function isoShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  castLen = 0.75,
  alpha = 0.62,
) {
  const s = isoShadowParams(rx, ry, castLen);
  ctx.save();
  // 1. Sombra direccional proyectada (eje 2:1 hacia abajo-derecha)
  ctx.translate(cx + s.castDx, cy + s.castDy);
  ctx.rotate(s.castRot);
  ctx.scale(1, s.castRy / s.castRx);
  ctx.fillStyle = rgrad(ctx, 0, 0, 0, s.castRx, [
    [0, `rgba(2,3,6,${alpha * 0.68})`],
    [0.58, `rgba(2,3,6,${alpha * 0.34})`],
    [1, 'rgba(2,3,6,0)'],
  ]);
  ctx.beginPath();
  ctx.arc(0, 0, s.castRx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Oclusión ambiental de contacto justo en el apoyo
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, s.aoRy / s.aoRx);
  ctx.fillStyle = rgrad(ctx, 0, 0, 0, s.aoRx, [
    [0, `rgba(1,2,4,${Math.min(0.92, alpha * 1.25)})`],
    [0.65, `rgba(2,3,6,${alpha * 0.65})`],
    [1, 'rgba(2,3,6,0)'],
  ]);
  ctx.beginPath();
  ctx.arc(0, 0, s.aoRx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Grano pictórico / textura de pincel seco (ideal dentro de un ctx.clip()) */
export function painterlyGrain(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  alpha = 0.1,
  count = 140,
  lightHex = '#dce4f0',
  darkHex = '#040509',
) {
  const r = rngf(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const px0 = x + r() * w;
    const py0 = y + r() * h;
    const rx = 2 + r() * 9;
    const ry = 0.8 + r() * 3.2;
    const ang = (r() - 0.5) * 1.4;
    const isLight = r() < 0.42;
    ell(ctx, px0, py0, rx, ry, ang);
    ctx.fillStyle = hexToRgba(isLight ? lightHex : darkHex, alpha * (0.4 + r() * 0.8));
    ctx.fill();
  }
  ctx.restore();
}

/** Trama de tinta sutil (hatch) para zonas en sombra profunda estilo ilustración oscura */
export function inkHatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  spacing = 7,
  angle = -0.65,
  alpha = 0.24,
  lw = 1.1,
) {
  ctx.save();
  ctx.strokeStyle = `rgba(4,5,9,${alpha})`;
  ctx.lineWidth = lw;
  const diag = Math.hypot(w, h);
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  for (let pos = -diag / 2; pos <= diag / 2; pos += spacing) {
    ctx.beginPath();
    ctx.moveTo(pos, -diag / 2);
    ctx.lineTo(pos, diag / 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Filo de luz direccional (rim light) sobre un trazo existente */
export function rimStroke(ctx: CanvasRenderingContext2D, color: string, lw = 1.6, alpha = 0.65) {
  ctx.save();
  ctx.strokeStyle = hexToRgba(color, alpha);
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.restore();
}

/**
 * Dibuja un cúmulo orgánico y pictórico de follaje con sombra inferior,
 * hojas superpuestas con bordes de tinta y borde superior bañado en luz de luna.
 */
export function drawLeafCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  cols: { deep: string; mid: string; light: string; rim: string },
  seed: number,
  density = 38,
) {
  const r = rngf(seed);
  // Masa base sombreada con contorno fuerte
  ctx.beginPath();
  const lobes = 11;
  for (let i = 0; i <= lobes; i++) {
    const a = (i / lobes) * Math.PI * 2;
    const jit = 0.84 + r() * 0.28;
    const lx = cx + Math.cos(a) * rx * jit;
    const ly = cy + Math.sin(a) * ry * jit;
    if (i === 0) ctx.moveTo(lx, ly);
    else {
      const pa = ((i - 0.5) / lobes) * Math.PI * 2;
      const cpx = cx + Math.cos(pa) * rx * (1.06 + r() * 0.16);
      const cpy = cy + Math.sin(pa) * ry * (1.06 + r() * 0.16);
      ctx.quadraticCurveTo(cpx, cpy, lx, ly);
    }
  }
  ctx.closePath();
  fillStroke(
    ctx,
    rgrad(ctx, cx - rx * 0.25, cy - ry * 0.3, rx * 0.1, rx * 1.15, [
      [0, cols.mid],
      [0.58, cols.deep],
      [1, '#080712'],
    ]),
    INK,
    3.2,
  );

  // Hojas pictóricas individuales por capas (oscuras abajo, luminosas arriba-izquierda)
  for (let i = 0; i < density; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.pow(r(), 0.62);
    const lx = cx + Math.cos(a) * rx * 0.92 * d;
    const ly = cy + Math.sin(a) * ry * 0.88 * d;
    const lrx = 7 + r() * 11;
    const lry = 3.2 + r() * 4.8;
    const rot = Math.atan2(ly - cy, lx - cx) + (r() - 0.5) * 0.8;
    const lit = (cx - lx) / (rx + 1) * 0.5 + (cy - ly) / (ry + 1) * 0.65;
    const fill = lit > 0.25 ? cols.light : lit > -0.15 ? cols.mid : cols.deep;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(-lrx, 0);
    ctx.quadraticCurveTo(0, -lry, lrx, 0);
    ctx.quadraticCurveTo(0, lry, -lrx, 0);
    ctx.closePath();
    fillStroke(ctx, fill, INK, 1.5);
    if (lit > 0.35 && r() < 0.75) {
      ctx.beginPath();
      ctx.moveTo(-lrx * 0.65, -lry * 0.2);
      ctx.quadraticCurveTo(0, -lry * 0.85, lrx * 0.6, -lry * 0.1);
      rimStroke(ctx, cols.rim, 1.1, 0.72);
    }
    ctx.restore();
  }
}

/** Llama pictórica multicapa con núcleo incandescente */
export function drawFlame(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  w: number,
  h: number,
  outerCol = '#d85820',
  midCol = '#ff9c38',
  coreCol = '#fff2c4',
) {
  // Lengua exterior con borde de tinta
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.55, baseY);
  ctx.bezierCurveTo(cx - w * 0.75, baseY - h * 0.42, cx - w * 0.22, baseY - h * 0.62, cx - w * 0.08, baseY - h);
  ctx.bezierCurveTo(cx + w * 0.18, baseY - h * 0.68, cx + w * 0.72, baseY - h * 0.45, cx + w * 0.52, baseY);
  ctx.closePath();
  fillStroke(
    ctx,
    lgrad(ctx, cx, baseY - h, cx, baseY, [
      [0, midCol],
      [0.55, outerCol],
      [1, '#7a1f14'],
    ]),
    INK,
    2,
  );
  // Lengua secundaria
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.34, baseY);
  ctx.bezierCurveTo(cx - w * 0.42, baseY - h * 0.38, cx - w * 0.06, baseY - h * 0.56, cx + w * 0.04, baseY - h * 0.76);
  ctx.bezierCurveTo(cx + w * 0.24, baseY - h * 0.48, cx + w * 0.38, baseY - h * 0.3, cx + w * 0.32, baseY);
  ctx.closePath();
  ctx.fillStyle = midCol;
  ctx.fill();
  // Corazón blanco-dorado
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.18, baseY);
  ctx.bezierCurveTo(cx - w * 0.2, baseY - h * 0.26, cx - w * 0.02, baseY - h * 0.36, cx, baseY - h * 0.48);
  ctx.bezierCurveTo(cx + w * 0.08, baseY - h * 0.34, cx + w * 0.2, baseY - h * 0.24, cx + w * 0.18, baseY);
  ctx.closePath();
  ctx.fillStyle = coreCol;
  ctx.fill();
}
