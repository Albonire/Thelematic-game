import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BIOME_ATMOSPHERE,
  MAX_SHADER_LIGHTS,
  screenToShaderUV,
  computeTorchFlicker,
  stepTransientLights,
  packLightUniforms,
  packBeamUniforms,
  hexToRgbNorm,
} from './lighting';
import type { ShaderLightInput, TransientSpellLight } from './lighting';

test('screenToShaderUV inverts Y axis for WebGL PostFXPipeline coordinates', () => {
  const topLeft = screenToShaderUV(0, 0, 1600, 900);
  assert.equal(topLeft.u, 0);
  assert.equal(topLeft.v, 1);

  const bottomRight = screenToShaderUV(1600, 900, 1600, 900);
  assert.equal(bottomRight.u, 1);
  assert.equal(bottomRight.v, 0);

  const center = screenToShaderUV(800, 450, 1600, 900);
  assert.equal(center.u, 0.5);
  assert.equal(center.v, 0.5);
});

test('computeTorchFlicker stays organic and bounded within safe luminance limits', () => {
  const steady = computeTorchFlicker(3.2, 1.0, 0);
  assert.equal(steady.intensityMul, 1);
  assert.equal(steady.radiusMul, 1);

  let minI = Infinity;
  let maxI = -Infinity;
  for (let t = 0; t < 12; t += 0.05) {
    const f = computeTorchFlicker(t, 2.7, 0.22);
    minI = Math.min(minI, f.intensityMul);
    maxI = Math.max(maxI, f.intensityMul);
    assert.ok(f.intensityMul >= 0.55 && f.intensityMul <= 1.25);
    assert.ok(f.radiusMul >= 0.86 && f.radiusMul <= 1.15);
  }
  // Asegurar que realmente parpadea
  assert.ok(maxI - minI > 0.2);
});

test('packLightUniforms prioritizes player/spell lights and caps at MAX_SHADER_LIGHTS', () => {
  const lights: ShaderLightInput[] = [];
  for (let i = 0; i < 20; i++) {
    lights.push({
      screenX: 200 + (i % 6) * 200,
      screenY: 200 + Math.floor(i / 6) * 180,
      radius: 0.3,
      intensity: 0.8,
      r: 1,
      g: 0.6,
      b: 0.2,
      flickerAmp: 0.16,
      seed: i * 1.3,
      priority: 1,
    });
  }
  // Luz del jugador de máxima prioridad
  lights.push({
    screenX: 800,
    screenY: 450,
    radius: 0.38,
    intensity: 1.25,
    r: 0.4,
    g: 1,
    b: 0.8,
    flickerAmp: 0,
    seed: 0,
    priority: 10,
  });

  const packed = packLightUniforms(lights, 1.5, 1600, 900);
  assert.equal(packed.count, MAX_SHADER_LIGHTS);
  // Primera luz debe ser la del jugador en el centro (0.5, 0.5)
  assert.equal(packed.posParam[0], 0.5);
  assert.equal(packed.posParam[1], 0.5);
  assert.ok(packed.color[1] > 0.9);
});

test('stepTransientLights decays and removes expired combat flashes', () => {
  const flashes: TransientSpellLight[] = [
    { wx: 100, wy: 100, liftY: 40, radius: 0.35, intensity: 1.4, r: 0.3, g: 0.8, b: 1, life: 0.2, maxLife: 0.2, flickerAmp: 0, seed: 1 },
    { wx: 200, wy: 200, liftY: 40, radius: 0.45, intensity: 1.8, r: 0.3, g: 1, b: 0.6, life: 0.5, maxLife: 0.5, flickerAmp: 0, seed: 2 },
  ];
  stepTransientLights(flashes, 0.25);
  assert.equal(flashes.length, 1);
  assert.ok(Math.abs(flashes[0].life - 0.25) < 1e-6);
});

test('packBeamUniforms and biome profiles provide valid presets for all three biomes', () => {
  const packed = packBeamUniforms(
    [
      { screenX: 800, screenY: 450, width: 0.09, intensity: 1.0 },
      { screenX: 4000, screenY: 450, width: 0.09, intensity: 1.0 }, // fuera de vista
    ],
    1600,
    900,
  );
  assert.equal(packed.count, 1);
  assert.equal(packed.data[0], 0.5);
  assert.equal(packed.data[1], 0.5);

  const [r, g, b] = hexToRgbNorm(0xff8000);
  assert.equal(r, 1);
  assert.ok(Math.abs(g - 128 / 255) < 0.01);
  assert.equal(b, 0);

  for (const id of ['erebus', 'oceanus', 'fields'] as const) {
    const p = BIOME_ATMOSPHERE[id];
    assert.ok(p.ambientFloor >= 0.16 && p.ambientFloor <= 0.28);
    assert.ok(p.fogDensity > 0.25);
    assert.ok(p.beamIntensity > 0.3);
    assert.ok(p.shimmerStrength > 0.1);
    assert.ok(p.emberStrength > 0.2);
  }
});
