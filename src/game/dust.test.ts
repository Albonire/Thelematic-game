import test from 'node:test';
import assert from 'node:assert/strict';
import { createDustField, stepDustField, resizeDustField, getDustColor, BIOME_DUST_PALETTES } from './dust';

test('createDustField builds three distinct parallax depth planes', () => {
  const field = createDustField(1440, 900, 42, 1);
  const far = field.motes.filter((m) => m.layer === 'far');
  const mid = field.motes.filter((m) => m.layer === 'mid');
  const near = field.motes.filter((m) => m.layer === 'near');

  assert.ok(far.length > 0 && mid.length > 0 && near.length > 0);
  assert.ok(far[0].parallax < mid[0].parallax);
  assert.ok(mid[0].parallax < near[0].parallax);
  assert.ok(near[0].parallax > 1.0, 'near layer should move faster than camera for depth parallax');
});

test('stepDustField wraps continuously on camera scroll and keeps alpha subtle', () => {
  const field = createDustField(1280, 720, 7, 1);
  stepDustField(field, 0.016, 0, 0);
  const farBefore = field.motes.find((m) => m.layer === 'far')!.screenX;
  const nearBefore = field.motes.find((m) => m.layer === 'near')!.screenX;

  stepDustField(field, 0.016, 100, 0);
  const farAfter = field.motes.find((m) => m.layer === 'far')!.screenX;
  const nearAfter = field.motes.find((m) => m.layer === 'near')!.screenX;

  // Parallax delta on near plane is larger than on far plane (modulo wrap)
  const delta = (a: number, b: number) => {
    let d = b - a;
    if (d > field.spanW / 2) d -= field.spanW;
    if (d < -field.spanW / 2) d += field.spanW;
    return Math.abs(d);
  };
  assert.ok(delta(nearBefore, nearAfter) > delta(farBefore, farAfter));

  for (const m of field.motes) {
    assert.ok(m.screenX >= -field.margin && m.screenX <= 1280 + field.margin);
    assert.ok(m.screenY >= -field.margin && m.screenY <= 720 + field.margin);
    assert.ok(m.alpha >= 0 && m.alpha <= 0.4, `dust alpha should stay subtle, got ${m.alpha}`);
  }
});

test('resizeDustField preserves mote count and updates wrap bounds', () => {
  const field = createDustField(1600, 900, 9, 0.8);
  const countBefore = field.motes.length;
  resizeDustField(field, 390, 844);
  assert.equal(field.motes.length, countBefore);
  assert.equal(field.spanW, 390 + field.margin * 2);
  assert.equal(field.spanH, 844 + field.margin * 2);
});

test('getDustColor returns valid biome palette colors', () => {
  assert.equal(getDustColor('erebus', 0), BIOME_DUST_PALETTES.erebus[0]);
  assert.equal(getDustColor('oceanus', 4), BIOME_DUST_PALETTES.oceanus[1]);
  assert.equal(getDustColor('fields', -1), BIOME_DUST_PALETTES.fields[2]);
});
