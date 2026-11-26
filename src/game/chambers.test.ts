import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAMBERS,
  signedDistanceToChamber,
  isWalkable,
  clampToChamber,
  sampleWalkablePoint,
  getChamber,
} from './chambers';

test('all handcrafted organic chambers have valid walkable spawn, orb, boss, door entries, pots, and hazards', () => {
  for (const [biome, list] of Object.entries(CHAMBERS)) {
    for (const ch of list) {
      assert.equal(
        isWalkable(ch.spawnPoint.x, ch.spawnPoint.y, ch, 20),
        true,
        `${biome}/${ch.id}: spawnPoint must be safely walkable`,
      );
      assert.equal(
        isWalkable(ch.orbPoint.x, ch.orbPoint.y, ch, 24),
        true,
        `${biome}/${ch.id}: orbPoint must be safely walkable`,
      );
      assert.equal(
        isWalkable(ch.bossPoint.x, ch.bossPoint.y, ch, 24),
        true,
        `${biome}/${ch.id}: bossPoint must be safely walkable`,
      );
      for (const side of ['E', 'W'] as const) {
        const d = ch.doors[side];
        assert.equal(
          isWalkable(d.entryX, d.entryY, ch, 18),
          true,
          `${biome}/${ch.id}: door ${side} entry (${d.entryX},${d.entryY}) must be walkable`,
        );
      }
      for (const p of ch.potSpots) {
        assert.equal(
          isWalkable(p.x, p.y, ch, 12),
          true,
          `${biome}/${ch.id}: potSpot (${p.x},${p.y}) must be walkable`,
        );
      }
      for (const h of ch.hazards) {
        assert.equal(
          isWalkable(h.x, h.y, ch, 18),
          true,
          `${biome}/${ch.id}: hazard (${h.x},${h.y}) must be walkable`,
        );
      }
      for (const o of ch.obst) {
        assert.equal(
          isWalkable(o.x, o.y, ch, 8),
          true,
          `${biome}/${ch.id}: obstacle (${o.x},${o.y}) must be on solid ground`,
        );
      }
    }
  }
});

test('bridges connect clearings seamlessly while surrounding void is rejected', () => {
  const erebus0 = getChamber('erebus', 0);
  // Punto medio del puente diagonal principal entre (540,520) y (770,700)
  assert.equal(isWalkable(655, 610, erebus0, 20), true);
  // Abismo profundo fuera del puente al suroeste del claro norte
  assert.equal(isWalkable(150, 1150, erebus0, 0), false);
  assert.equal(signedDistanceToChamber(150, 1150, erebus0) > 60, true);
});

test('interior chasms reject entities and clampToChamber slides them back onto walkable ground', () => {
  const erebus1 = getChamber('erebus', 1);
  // Centro del pozo abisal central (670, 665) no debe ser caminable
  assert.equal(isWalkable(670, 665, erebus1, 0), false);
  // Al empujar una entidad desde el borde del abismo, clampToChamber la devuelve al suelo firme
  const clamped = clampToChamber(670, 560, 17, erebus1);
  assert.equal(signedDistanceToChamber(clamped.x, clamped.y, erebus1) <= -14, true);

  const oceanus1 = getChamber('oceanus', 1);
  assert.equal(isWalkable(740, 515, oceanus1, 0), false);
  assert.equal(isWalkable(740, 845, oceanus1, 0), false);
  // Pasarela central entre ambas brechas sí es caminable
  assert.equal(isWalkable(740, 675, oceanus1, 18), true);
});

test('sampleWalkablePoint always returns valid interior coordinates with margin', () => {
  let seed = 42;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (const ch of [getChamber('erebus', 0), getChamber('erebus', 1), getChamber('oceanus', 0), getChamber('fields', 1)]) {
    for (let i = 0; i < 20; i++) {
      const pt = sampleWalkablePoint(ch, 24, rng);
      assert.equal(isWalkable(pt.x, pt.y, ch, 24), true);
    }
  }
});
