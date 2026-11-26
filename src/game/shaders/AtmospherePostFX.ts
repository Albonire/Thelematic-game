// ───────────────────────────────────────────────────────────────
//  HADES.NET · AtmospherePostFX (Phaser 3 WebGL PostFXPipeline)
//  Shader de espacio pantalla exclusivo de la cámara del mundo
//  (el HUD de UIScene queda 100% nítido y libre de niebla):
//   · Oscuridad dramática tallada por antorchas parpadeantes y magia
//   · Haces de luz volumétricos diagonales (god-rays)
//   · Neblina FBM anclada al desplazamiento de la cámara
//   · Brillo especular / cáusticas animadas en el suelo por bioma
//   · Brasas / esporas brillantes flotando en el shader
// ───────────────────────────────────────────────────────────────
import Phaser from 'phaser';
import { MAX_SHADER_LIGHTS, MAX_SHADER_BEAMS, BIOME_ATMOSPHERE } from './lighting';
import type { BiomeAtmosphereProfile } from './lighting';

export const ATMOSPHERE_PIPELINE_KEY = 'AtmospherePostFX';

const FRAG_SHADER = `
precision mediump float;

uniform sampler2D uMainSampler;
varying vec2 outTexCoord;

uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uCamScroll;

uniform vec3 uAmbientColor;
uniform float uAmbientFloor;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform vec3 uBeamColor;
uniform float uBeamIntensity;
uniform vec3 uShimmerColor;
uniform float uShimmerStrength;
uniform vec3 uEmberColor;
uniform float uEmberStrength;
uniform float uVignette;

uniform int uLightCount;
uniform vec4 uLightPosParam[${MAX_SHADER_LIGHTS}];
uniform vec3 uLightColor[${MAX_SHADER_LIGHTS}];

uniform int uBeamCount;
uniform vec4 uBeams[${MAX_SHADER_BEAMS}];

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm2(vec2 p) {
  float v = 0.58 * vnoise(p);
  p = mat2(0.80, -0.60, 0.60, 0.80) * p * 2.07 + vec2(13.1, 7.7);
  v += 0.42 * vnoise(p);
  return v;
}

/** Capa procedural rápida de brasas / esporas flotantes con núcleo y halo */
float emberLayer(vec2 worldP, float t, float scale, float speed) {
  vec2 p = worldP * scale;
  p.y -= t * speed;
  p.x += sin(p.y * 0.75 + t * 0.85) * 0.34;
  vec2 id = floor(p);
  vec2 f = fract(p) - 0.5;
  float rnd = hash21(id);
  if (rnd < 0.64) return 0.0;
  vec2 offset = vec2(
    sin(rnd * 43.1 + t * 1.4) * 0.28,
    cos(rnd * 29.7 + t * 1.1) * 0.28
  );
  vec2 dVec = f - offset;
  float d2 = dot(dVec, dVec);
  if (d2 > 0.14) return 0.0;
  float d = sqrt(d2);
  float flicker = 0.62 + 0.38 * sin(t * (4.2 + rnd * 6.0) + rnd * 25.0);
  float core = smoothstep(0.14, 0.02, d);
  float halo = smoothstep(0.36, 0.05, d) * 0.56;
  return (core + halo) * flicker;
}

void main() {
  vec2 uv = outTexCoord;
  vec4 base = texture2D(uMainSampler, uv);
  float aspect = uResolution.x / max(1.0, uResolution.y);

  // Coordenadas ancladas al mundo (la niebla y el brillo siguen al terreno al mover la cámara)
  vec2 worldUV = vec2((uv.x + uCamScroll.x) * aspect, uv.y - uCamScroll.y);

  // ── 1. Neblina FBM optimizada (2 octavas + onda de deriva suave) ──
  float fogA = fbm2(worldUV * 1.85 + vec2(uTime * 0.032, -uTime * 0.015));
  float fogWave = 0.5 + 0.25 * sin(worldUV.x * 5.2 - uTime * 0.35 + fogA * 3.1)
                      + 0.25 * cos(worldUV.y * 4.6 + uTime * 0.28);
  float fogNoise = clamp(fogA * 0.72 + fogWave * 0.36 - 0.10, 0.0, 1.0);

  // ── 2. Iluminación dinámica de antorchas parpadeantes y hechizos (con descarte rápido d2) ──
  vec3 lightAccum = vec3(0.0);
  vec3 coreGlow = vec3(0.0);
  vec3 fogLit = vec3(0.0);
  float visAccum = 0.0;

  for (int i = 0; i < ${MAX_SHADER_LIGHTS}; i++) {
    if (i >= uLightCount) break;
    vec4 lp = uLightPosParam[i];
    float rad = max(0.001, lp.z);
    vec2 diff = uv - lp.xy;
    // Relación elíptica isométrica 2:1 en espacio pantalla
    vec2 eDiff = vec2(diff.x * aspect * 0.84, diff.y * 1.18);
    float d2 = dot(eDiff, eDiff);
    if (d2 >= rad * rad) continue;
    vec3 lc = uLightColor[i];
    float dist = sqrt(d2);
    float normD = 1.0 - dist / rad;
    float att = normD * normD * (0.48 + 0.52 * normD) * lp.w;
    lightAccum += lc * att;
    visAccum += att;
    if (dist < rad * 0.42) {
      float core = 1.0 - dist / (rad * 0.42);
      coreGlow += lc * core * core * lp.w * 0.14;
    }
    fogLit += lc * att * 0.46;
  }

  // ── 3. Haces de luz volumétricos diagonales (con descarte rápido por banda) ──
  float beamAccum = 0.0;
  vec2 beamDir = vec2(0.4392, -0.8984);
  vec2 beamPerp = vec2(0.8984, 0.4392);

  for (int j = 0; j < ${MAX_SHADER_BEAMS}; j++) {
    if (j >= uBeamCount) break;
    vec4 bm = uBeams[j];
    vec2 rel = vec2((uv.x - bm.x) * aspect, uv.y - bm.y);
    float along = dot(rel, beamDir);
    if (along > 0.24 || along < -1.42) continue;
    float perp = abs(dot(rel, beamPerp));
    float spread = bm.z * (1.0 + clamp(-along, 0.0, 1.25) * 0.62);
    if (perp >= spread * 1.52) continue;
    float radial = smoothstep(spread * 1.50, 0.0, perp);
    float endFade = smoothstep(0.22, -0.06, along) * smoothstep(-1.40, -0.18, along);
    float dustStreak = 0.68 + 0.32 * sin(perp * 44.0 + uTime * 0.9 + float(j) * 2.1);
    float mistMod = 0.70 + 0.50 * fogNoise;
    beamAccum += radial * endFade * dustStreak * mistMod * bm.w;
  }
  beamAccum = clamp(beamAccum, 0.0, 1.45);

  // ── 4. Claroscuro denso + preservación de legibilidad para telégrafos, pips y VFX ──
  float luma = dot(base.rgb, vec3(0.299, 0.587, 0.114));
  float maxC = max(base.r, max(base.g, base.b));
  float minC = min(base.r, min(base.g, base.b));
  float sat = maxC - minC;
  float selfLit = smoothstep(0.25, 0.56, sat) * smoothstep(0.20, 0.50, luma) * 0.80
                + smoothstep(0.75, 0.96, luma) * 0.46;
  selfLit = clamp(selfLit, 0.0, 0.90);

  vec3 shadowBase = uAmbientColor + vec3(uAmbientFloor);
  vec3 rawLight = shadowBase + lightAccum * 1.24 + uBeamColor * (beamAccum * uBeamIntensity * 0.68);
  vec3 totalLight = rawLight / (vec3(1.0) + max(rawLight - vec3(1.05), vec3(0.0)) * 0.82);
  vec3 litColor = base.rgb * totalLight + base.rgb * selfLit * 0.56;

  // ── 5. Brillo especular / cáusticas del suelo por bioma ──
  float wave1 = sin(worldUV.x * 15.0 + worldUV.y * 10.5 + uTime * 1.55);
  float wave2 = sin(worldUV.x * 21.0 - worldUV.y * 16.0 - uTime * 1.15);
  float caustic = smoothstep(0.56, 0.96, 0.5 + 0.25 * wave1 + 0.25 * wave2);
  float floorMask = smoothstep(0.05, 0.22, luma) * smoothstep(0.78, 0.26, luma);
  float lightReach = clamp(0.18 + visAccum * 0.78 + beamAccum * 0.72, 0.0, 1.0);
  litColor += uShimmerColor * caustic * floorMask * lightReach * uShimmerStrength * 0.68;

  // ── 6. Dispersión de núcleos de antorcha y haces volumétricos en aire ──
  litColor += coreGlow;
  litColor += uBeamColor * (beamAccum * uBeamIntensity * 0.24);

  // ── 7. Neblina de espacio pantalla (más densa en bordes, se disipa suavemente en focos) ──
  vec2 centered = (uv - 0.5) * vec2(aspect * 0.78, 1.0);
  float edgeDist = length(centered);
  float edgeFog = smoothstep(0.20, 0.90, edgeDist);
  float fogClear = clamp(1.0 - visAccum * 0.28, 0.40, 1.0);
  float fogAmt = clamp(fogNoise * uFogDensity * (0.46 + 0.62 * edgeFog) * fogClear, 0.0, 0.66);
  vec3 fogTint = uFogColor + fogLit * 0.48 + uBeamColor * (beamAccum * uBeamIntensity * 0.36);
  litColor = mix(litColor, fogTint, fogAmt);

  // ── 8. Brasas / esporas luminosas flotantes en el shader (una sola pasada eficiente) ──
  float embers = emberLayer(worldUV + vec2(0.15, 0.0), uTime, 4.2, 0.28) * uEmberStrength;
  float emberVis = clamp(0.45 + visAccum * 0.55 + uEmberStrength * 0.45, 0.0, 1.35);
  litColor += uEmberColor * embers * emberVis * 0.95;

  // ── 9. Viñeta cinematográfica oscura y compresión fílmica suave de altas luces ──
  float vig = 1.0 - smoothstep(0.40, 1.10, edgeDist) * uVignette;
  litColor *= clamp(vig, 0.30, 1.0);
  vec3 softCol = litColor / (vec3(1.0) + max(litColor - vec3(0.76), vec3(0.0)) * 0.85);

  gl_FragColor = vec4(clamp(softCol, 0.0, 1.0), base.a);
}
`;

export class AtmospherePostFX extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  private elapsed = 0;
  private camScrollX = 0;
  private camScrollY = 0;
  private profile: BiomeAtmosphereProfile = BIOME_ATMOSPHERE.erebus;

  private lightCount = 0;
  private lightPosParam = new Float32Array(MAX_SHADER_LIGHTS * 4);
  private lightColor = new Float32Array(MAX_SHADER_LIGHTS * 3);

  private beamCount = 0;
  private beamData = new Float32Array(MAX_SHADER_BEAMS * 4);

  constructor(game: Phaser.Game) {
    super({
      game,
      name: ATMOSPHERE_PIPELINE_KEY,
      fragShader: FRAG_SHADER,
    });
  }

  public setProfile(profile: BiomeAtmosphereProfile) {
    this.profile = profile;
  }

  public setFrameState(
    time: number,
    camScrollNormX: number,
    camScrollNormY: number,
    lightCount: number,
    lightPosParam: Float32Array,
    lightColor: Float32Array,
    beamCount: number,
    beamData: Float32Array,
  ) {
    this.elapsed = time;
    this.camScrollX = camScrollNormX;
    this.camScrollY = camScrollNormY;
    this.lightCount = lightCount;
    this.lightPosParam.set(lightPosParam);
    this.lightColor.set(lightColor);
    this.beamCount = beamCount;
    this.beamData.set(beamData);
  }

  onPreRender() {
    const p = this.profile;
    this.set1f('uTime', this.elapsed);
    this.set2f('uResolution', this.renderer.width, this.renderer.height);
    this.set2f('uCamScroll', this.camScrollX, this.camScrollY);

    this.set3f('uAmbientColor', p.ambientColor[0], p.ambientColor[1], p.ambientColor[2]);
    this.set1f('uAmbientFloor', p.ambientFloor);
    this.set3f('uFogColor', p.fogColor[0], p.fogColor[1], p.fogColor[2]);
    this.set1f('uFogDensity', p.fogDensity);
    this.set3f('uBeamColor', p.beamColor[0], p.beamColor[1], p.beamColor[2]);
    this.set1f('uBeamIntensity', p.beamIntensity);
    this.set3f('uShimmerColor', p.shimmerColor[0], p.shimmerColor[1], p.shimmerColor[2]);
    this.set1f('uShimmerStrength', p.shimmerStrength);
    this.set3f('uEmberColor', p.emberColor[0], p.emberColor[1], p.emberColor[2]);
    this.set1f('uEmberStrength', p.emberStrength);
    this.set1f('uVignette', p.vignette);

    this.set1i('uLightCount', this.lightCount);
    this.set4fv('uLightPosParam', this.lightPosParam);
    this.set3fv('uLightColor', this.lightColor);

    this.set1i('uBeamCount', this.beamCount);
    this.set4fv('uBeams', this.beamData);
  }
}
