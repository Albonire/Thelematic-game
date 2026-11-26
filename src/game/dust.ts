// ───────────────────────────────────────────────────────────────
//  HADES.NET · Sistema de partículas de polvo ambiental en paralelo
//  Tres planos de profundidad (fondo, cámara media, primer plano)
//  con paralaje real y envolvimiento continuo alrededor de la vista
//  para potenciar la percepción de profundidad sin crear basura (GC).
// ───────────────────────────────────────────────────────────────
import type { BiomeId } from './art_env';

export type DustLayer = 'far' | 'mid' | 'near';

export interface DustMote {
  layer: DustLayer;
  /** Coordenada en el espacio envuelto del plano (px) */
  x: number;
  y: number;
  /** Velocidad base de deriva (px/s) */
  vx: number;
  vy: number;
  /** Oscilación orgánica horizontal */
  swayAmp: number;
  swayFreq: number;
  /** Fase inicial determinista */
  phase: number;
  /** Escala base del sprite */
  size: number;
  /** Transparencia pico sutil (0.06..0.34) */
  baseAlpha: number;
  /** Frecuencia de parpadeo suave al cruzar haces de luz */
  twinkleFreq: number;
  /** Factor de paralaje respecto al scroll de cámara */
  parallax: number;
  /** Índice en la paleta del bioma */
  colorIdx: number;
  /** Coordenadas proyectadas en pantalla (actualizadas en sitio) */
  screenX: number;
  screenY: number;
  /** Opacidad calculada final en 0..1 */
  alpha: number;
  /** Escala animada final */
  scale: number;
}

export interface DustField {
  motes: DustMote[];
  spanW: number;
  spanH: number;
  margin: number;
  time: number;
}

export const BIOME_DUST_PALETTES: Record<BiomeId, readonly [number, number, number]> = {
  erebus: [0xc6bce8, 0xe9d8b4, 0x9aa8d8],
  oceanus: [0x9eeae2, 0xc7f2ec, 0xe8d9a8],
  fields: [0xe6d6bc, 0xf2b578, 0xc9b4b8],
};

export interface DustLayerSpec {
  layer: DustLayer;
  count: number;
  parallax: number;
  sizeMin: number;
  sizeMax: number;
  alphaMin: number;
  alphaMax: number;
  vxMin: number;
  vxMax: number;
  vyMin: number;
  vyMax: number;
  swayMin: number;
  swayMax: number;
}

export const DUST_LAYERS: readonly DustLayerSpec[] = [
  {
    // Fondo lejano sobre el abismo y arquitectura de fondo
    layer: 'far',
    count: 34,
    parallax: 0.62,
    sizeMin: 0.24,
    sizeMax: 0.44,
    alphaMin: 0.14,
    alphaMax: 0.28,
    vxMin: -7,
    vxMax: 9,
    vyMin: -11,
    vyMax: -4,
    swayMin: 5,
    swayMax: 14,
  },
  {
    // Plano medio flotando sobre losas, antorchas y puentes
    layer: 'mid',
    count: 30,
    parallax: 0.92,
    sizeMin: 0.34,
    sizeMax: 0.62,
    alphaMin: 0.16,
    alphaMax: 0.34,
    vxMin: -11,
    vxMax: 13,
    vyMin: -15,
    vyMax: -5,
    swayMin: 8,
    swayMax: 20,
  },
  {
    // Plano cercano sutil (bokeh suave de primer plano con paralaje > 1)
    layer: 'near',
    count: 14,
    parallax: 1.16,
    sizeMin: 0.68,
    sizeMax: 1.08,
    alphaMin: 0.08,
    alphaMax: 0.18,
    vxMin: -16,
    vxMax: 18,
    vyMin: -20,
    vyMax: -8,
    swayMin: 12,
    swayMax: 26,
  },
];

/** PRNG determinista rápido (Mulberry32) para campos reproducibles y pruebas */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrapMod(v: number, span: number): number {
  const m = v % span;
  return m < 0 ? m + span : m;
}

/**
 * Crea un campo fijo de partículas de polvo en tres planos de profundidad.
 * `densityScale` permite aligerar suavemente el conteo en móviles pequeños (0.6..1.0).
 */
export function createDustField(
  viewW: number,
  viewH: number,
  seed = 1337,
  densityScale = 1,
): DustField {
  const rng = mulberry32(seed);
  const margin = 72;
  const spanW = Math.max(360, viewW) + margin * 2;
  const spanH = Math.max(360, viewH) + margin * 2;
  const scale = Math.max(0.5, Math.min(1, densityScale));
  const motes: DustMote[] = [];

  for (const spec of DUST_LAYERS) {
    const count = Math.max(4, Math.round(spec.count * scale));
    for (let i = 0; i < count; i++) {
      const r = () => rng();
      const lerpR = (a: number, b: number) => a + (b - a) * r();
      motes.push({
        layer: spec.layer,
        x: r() * spanW,
        y: r() * spanH,
        vx: lerpR(spec.vxMin, spec.vxMax),
        vy: lerpR(spec.vyMin, spec.vyMax),
        swayAmp: lerpR(spec.swayMin, spec.swayMax),
        swayFreq: lerpR(0.32, 0.85),
        phase: r() * Math.PI * 2,
        size: lerpR(spec.sizeMin, spec.sizeMax),
        baseAlpha: lerpR(spec.alphaMin, spec.alphaMax),
        twinkleFreq: lerpR(0.55, 1.55),
        parallax: spec.parallax,
        colorIdx: Math.floor(r() * 3) % 3,
        screenX: 0,
        screenY: 0,
        alpha: 0,
        scale: 1,
      });
    }
  }

  return { motes, spanW, spanH, margin, time: 0 };
}

/** Reajusta el volumen de envoltura al cambiar el tamaño del viewport sin realocar motas. */
export function resizeDustField(field: DustField, viewW: number, viewH: number): void {
  const newW = Math.max(360, viewW) + field.margin * 2;
  const newH = Math.max(360, viewH) + field.margin * 2;
  const rx = newW / (field.spanW || 1);
  const ry = newH / (field.spanH || 1);
  for (let i = 0; i < field.motes.length; i++) {
    field.motes[i].x *= rx;
    field.motes[i].y *= ry;
  }
  field.spanW = newW;
  field.spanH = newH;
}

/**
 * Avanza todas las motas en sitio y calcula sus posiciones de pantalla con paralaje real.
 * `camScrollX` y `camScrollY` son el origen de la vista del mundo (cam.worldView.x / y).
 */
export function stepDustField(
  field: DustField,
  dt: number,
  camScrollX: number,
  camScrollY: number,
): void {
  const safeDt = Math.max(0, Math.min(dt, 0.08));
  field.time += safeDt;
  const T = field.time;
  const { spanW, spanH, margin, motes } = field;
  const viewW = spanW - margin * 2;
  const viewH = spanH - margin * 2;
  const edgePad = Math.max(24, margin * 0.7);

  for (let i = 0; i < motes.length; i++) {
    const m = motes[i];
    m.x += m.vx * safeDt;
    m.y += m.vy * safeDt;

    const swayX = Math.sin(T * m.swayFreq + m.phase) * m.swayAmp;
    const swayY = Math.cos(T * m.swayFreq * 0.72 + m.phase * 1.3) * (m.swayAmp * 0.35);

    const rawX = m.x + swayX - camScrollX * m.parallax;
    const rawY = m.y + swayY - camScrollY * m.parallax;

    const sx = wrapMod(rawX, spanW) - margin;
    const sy = wrapMod(rawY, spanH) - margin;

    m.screenX = sx;
    m.screenY = sy;

    // Fundido suave cerca de los bordes de envoltura para que jamás haya "pop"
    const edgeX = Math.min(
      Math.max(0, (sx + margin) / edgePad),
      Math.max(0, (viewW + margin - sx) / edgePad),
      1,
    );
    const edgeY = Math.min(
      Math.max(0, (sy + margin) / edgePad),
      Math.max(0, (viewH + margin - sy) / edgePad),
      1,
    );
    const edgeFade = edgeX * edgeY;
    const twinkle = 0.62 + 0.38 * Math.sin(T * m.twinkleFreq + m.phase * 2.1);

    m.alpha = m.baseAlpha * edgeFade * twinkle;
    m.scale = m.size * (0.92 + 0.14 * Math.sin(T * (m.twinkleFreq * 0.6) + m.phase));
  }
}

export function getDustColor(biome: BiomeId, colorIdx: number): number {
  const pal = BIOME_DUST_PALETTES[biome];
  return pal[((colorIdx % pal.length) + pal.length) % pal.length];
}
