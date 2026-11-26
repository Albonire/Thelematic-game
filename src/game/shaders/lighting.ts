// ───────────────────────────────────────────────────────────────
//  HADES.NET · Lógica pura de iluminación atmosférica, parpadeo
//  de antorchas multi-armónico, destellos de hechizos y empaquetado
//  de uniforms para el shader WebGL PostFX.
// ───────────────────────────────────────────────────────────────
import type { BiomeId } from '../art_env';

export const MAX_SHADER_LIGHTS = 14;
export const MAX_SHADER_BEAMS = 5;

export interface BiomeAtmosphereProfile {
  ambientColor: [number, number, number];
  ambientFloor: number;
  fogColor: [number, number, number];
  fogDensity: number;
  beamColor: [number, number, number];
  beamIntensity: number;
  shimmerColor: [number, number, number];
  shimmerStrength: number;
  emberColor: [number, number, number];
  emberStrength: number;
  vignette: number;
}

/** Perfiles de oscuridad densa tallada por antorchas, haces volumétricos, brillo de suelo y brasas. */
export const BIOME_ATMOSPHERE: Record<BiomeId, BiomeAtmosphereProfile> = {
  erebus: {
    ambientColor: [0.048, 0.052, 0.13],
    ambientFloor: 0.25,
    fogColor: [0.16, 0.14, 0.34],
    fogDensity: 0.38,
    beamColor: [0.72, 0.78, 1.0],
    beamIntensity: 0.62,
    shimmerColor: [0.7, 0.76, 1.0],
    shimmerStrength: 0.34,
    emberColor: [1.0, 0.68, 0.32],
    emberStrength: 0.42,
    vignette: 0.52,
  },
  oceanus: {
    ambientColor: [0.025, 0.098, 0.125],
    ambientFloor: 0.24,
    fogColor: [0.08, 0.32, 0.34],
    fogDensity: 0.42,
    beamColor: [0.42, 0.96, 0.88],
    beamIntensity: 0.66,
    shimmerColor: [0.45, 1.0, 0.9],
    shimmerStrength: 0.58,
    emberColor: [0.48, 1.0, 0.88],
    emberStrength: 0.46,
    vignette: 0.54,
  },
  fields: {
    ambientColor: [0.088, 0.062, 0.072],
    ambientFloor: 0.26,
    fogColor: [0.29, 0.22, 0.24],
    fogDensity: 0.4,
    beamColor: [1.0, 0.82, 0.48],
    beamIntensity: 0.58,
    shimmerColor: [0.96, 0.78, 0.54],
    shimmerStrength: 0.28,
    emberColor: [1.0, 0.54, 0.18],
    emberStrength: 0.88,
    vignette: 0.5,
  },
};

export interface ShaderLightInput {
  /** Coordenadas en espacio pantalla del viewport (0..viewW, 0..viewH, origen arriba-izquierda) */
  screenX: number;
  screenY: number;
  /** Radio normalizado en fracción de altura de pantalla (p. ej. 0.22..0.48) */
  radius: number;
  /** Intensidad (0..2.2) */
  intensity: number;
  /** Color RGB normalizado 0..1 */
  r: number;
  g: number;
  b: number;
  /** Amplitud de parpadeo orgánico (0 para magia fija, 0.14..0.24 para antorchas) */
  flickerAmp: number;
  /** Semilla de fase única por fuente */
  seed: number;
  /** Prioridad de empaquetado (jugador/hechizos > antorchas cercanas) */
  priority: number;
}

export interface ShaderBeamInput {
  screenX: number;
  screenY: number;
  width: number;
  intensity: number;
}

export interface TransientSpellLight {
  wx: number;
  wy: number;
  liftY: number;
  radius: number;
  intensity: number;
  r: number;
  g: number;
  b: number;
  life: number;
  maxLife: number;
  flickerAmp: number;
  seed: number;
}

export interface PackedLightUniforms {
  count: number;
  /** vec4[MAX_SHADER_LIGHTS]: (u, v, radius, intensity) */
  posParam: Float32Array;
  /** vec3[MAX_SHADER_LIGHTS]: (r, g, b) */
  color: Float32Array;
}

export interface PackedBeamUniforms {
  count: number;
  /** vec4[MAX_SHADER_BEAMS]: (u, v, width, intensity) */
  data: Float32Array;
}

/** Convierte color hexadecimal 0xRRGGBB a tupla [r, g, b] en 0..1. */
export function hexToRgbNorm(hex: number): [number, number, number] {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

/**
 * Convierte coordenadas de pantalla Phaser (origen arriba-izquierda) a UV WebGL
 * de PostFXPipeline (origen abajo-izquierda, donde v=1 es el borde superior).
 */
export function screenToShaderUV(screenX: number, screenY: number, viewW: number, viewH: number): { u: number; v: number } {
  return {
    u: screenX / (viewW || 1),
    v: 1.0 - screenY / (viewH || 1),
  };
}

/**
 * Parpadeo multi-armónico orgánico para antorchas y braseros:
 * combina respiración lenta, vaivén de llama medio y chisporroteo rápido.
 */
export function computeTorchFlicker(time: number, seed: number, flickerAmp: number): { intensityMul: number; radiusMul: number; warmShift: number } {
  if (flickerAmp <= 0) return { intensityMul: 1, radiusMul: 1, warmShift: 0 };
  const wave =
    0.46 * Math.sin(time * 5.8 + seed) +
    0.32 * Math.sin(time * 13.4 + seed * 2.17) +
    0.22 * Math.sin(time * 24.3 + seed * 4.61);
  const intensityMul = Math.max(0.55, 1 + wave * flickerAmp);
  const radiusMul = Math.max(0.86, 1 + wave * flickerAmp * 0.34);
  const warmShift = wave * flickerAmp * 0.25;
  return { intensityMul, radiusMul, warmShift };
}

/** Avanza y limpia destellos transitorios de hechizos/combate en sitio. */
export function stepTransientLights(lights: TransientSpellLight[], dt: number): void {
  for (let i = lights.length - 1; i >= 0; i--) {
    lights[i].life -= dt;
    if (lights[i].life <= 0) lights.splice(i, 1);
  }
}

/**
 * Filtra, prioriza y empaqueta hasta MAX_SHADER_LIGHTS luces activas en arreglos
 * planos listos para subir a los uniforms del fragment shader WebGL.
 */
export function packLightUniforms(
  candidates: ShaderLightInput[],
  time: number,
  viewW: number,
  viewH: number,
  outPosParam = new Float32Array(MAX_SHADER_LIGHTS * 4),
  outColor = new Float32Array(MAX_SHADER_LIGHTS * 3),
): PackedLightUniforms {
  const visible: { item: ShaderLightInput; u: number; v: number; score: number }[] = [];
  for (let i = 0; i < candidates.length; i++) {
    const item = candidates[i];
    if (item.intensity <= 0.005 || item.radius <= 0.005) continue;
    const { u, v } = screenToShaderUV(item.screenX, item.screenY, viewW, viewH);
    // Permitir derrame suave de antorchas apenas fuera de cámara
    if (u < -0.45 || u > 1.45 || v < -0.45 || v > 1.45) continue;
    const centerDist = Math.hypot(u - 0.5, v - 0.5);
    const score = item.priority * 10 - centerDist * 2.2 + item.intensity;
    visible.push({ item, u, v, score });
  }
  visible.sort((a, b) => b.score - a.score);
  const count = Math.min(MAX_SHADER_LIGHTS, visible.length);
  outPosParam.fill(0);
  outColor.fill(0);
  for (let i = 0; i < count; i++) {
    const { item, u, v } = visible[i];
    const fl = computeTorchFlicker(time, item.seed, item.flickerAmp);
    const pIdx = i * 4;
    outPosParam[pIdx] = u;
    outPosParam[pIdx + 1] = v;
    outPosParam[pIdx + 2] = item.radius * fl.radiusMul;
    outPosParam[pIdx + 3] = item.intensity * fl.intensityMul;
    const cIdx = i * 3;
    outColor[cIdx] = Math.min(1.4, item.r * (1 + fl.warmShift * 0.4));
    outColor[cIdx + 1] = Math.min(1.4, Math.max(0, item.g * (1 + fl.warmShift * 0.15)));
    outColor[cIdx + 2] = Math.min(1.4, Math.max(0, item.b * (1 - fl.warmShift * 0.25)));
  }
  return { count, posParam: outPosParam, color: outColor };
}

/** Empaqueta hasta MAX_SHADER_BEAMS haces volumétricos visibles en espacio pantalla. */
export function packBeamUniforms(
  beams: ShaderBeamInput[],
  viewW: number,
  viewH: number,
  outData = new Float32Array(MAX_SHADER_BEAMS * 4),
): PackedBeamUniforms {
  const visible: { u: number; v: number; width: number; intensity: number; dist: number }[] = [];
  for (let i = 0; i < beams.length; i++) {
    const b = beams[i];
    if (b.intensity <= 0.01) continue;
    const { u, v } = screenToShaderUV(b.screenX, b.screenY, viewW, viewH);
    if (u < -0.55 || u > 1.55 || v < -0.55 || v > 1.65) continue;
    visible.push({ u, v, width: b.width, intensity: b.intensity, dist: Math.hypot(u - 0.5, v - 0.5) });
  }
  visible.sort((a, b) => a.dist - b.dist);
  const count = Math.min(MAX_SHADER_BEAMS, visible.length);
  outData.fill(0);
  for (let i = 0; i < count; i++) {
    const idx = i * 4;
    outData[idx] = visible[i].u;
    outData[idx + 1] = visible[i].v;
    outData[idx + 2] = visible[i].width;
    outData[idx + 3] = visible[i].intensity;
  }
  return { count, data: outData };
}
