import test from 'node:test';
import assert from 'node:assert/strict';
import { hexToRgba, isoShadowParams, mixHex, parseHex } from './artutil';

test('parseHex and hexToRgba convert 3-digit and 6-digit hex strings accurately', () => {
  assert.deepEqual(parseHex('#05060a'), [5, 6, 10]);
  assert.deepEqual(parseHex('#fff'), [255, 255, 255]);
  assert.equal(hexToRgba('#e2c176', 0.5), 'rgba(226,193,118,0.5)');
  assert.equal(hexToRgba('#000000', 2), 'rgba(0,0,0,1)');
  assert.equal(hexToRgba('#000000', -1), 'rgba(0,0,0,0)');
});

test('mixHex interpolates smoothly and clamps t to [0, 1]', () => {
  assert.equal(mixHex('#000000', '#ffffff', 0), '#000000');
  assert.equal(mixHex('#000000', '#ffffff', 1), '#ffffff');
  assert.equal(mixHex('#000000', '#ffffff', 0.5), '#808080');
  assert.equal(mixHex('#102030', '#304050', -0.4), '#102030');
  assert.equal(mixHex('#102030', '#304050', 1.8), '#304050');
});

test('isoShadowParams anchors contact AO tightly and projects cast shadow along unified 2:1 axis', () => {
  const s = isoShadowParams(40, 16, 0.8);
  assert.ok(s.castDx > 0, 'cast shadow stretches right away from top-left key light');
  assert.ok(s.castDy > 0, 'cast shadow stretches down along isometric floor plane');
  assert.ok(s.castRx > s.aoRx, 'cast shadow is wider than tight contact AO');
  assert.ok(s.aoRx < 40 && s.aoRy < 16, 'contact AO sits cleanly inside base footprint');

  const zero = isoShadowParams(0, 0, -5);
  assert.ok(zero.aoRx > 0 && zero.aoRy > 0, 'safe non-zero radii for degenerate inputs');
  assert.equal(zero.castDx, 0);
  assert.equal(zero.castDy, 0);
});
