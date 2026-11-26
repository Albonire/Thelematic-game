import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEnemyCorpseLoot,
  createChamberCacheLoot,
  createOrbInspectTarget,
  createPotInspectTarget,
  applyLootItem,
  pickHoveredTarget,
} from './loot';
import { newRun } from './state';

test('createEnemyCorpseLoot grants enhanced spoils when defeated via ESTABLISHED', () => {
  let step = 0;
  const detRng = () => {
    const vals = [0.2, 0.25, 0.55, 0.8];
    return vals[step++ % vals.length];
  };
  const est = createEnemyCorpseLoot('spear', '', 'erebus', true, detRng);
  assert.equal(est.title, 'Lancero de Hueso');
  assert.match(est.statusLabel, /ESTABLISHED/);
  assert.equal(est.items.length, 2);

  const boss = createEnemyCorpseLoot('boss', 'captain', 'oceanus', false, detRng);
  assert.equal(boss.title, 'Capitán Abisal');
  assert.equal(boss.items.length, 2);
  assert.equal(boss.items[0].rarity, 'epic');
});

test('createChamberCacheLoot, orb, and pot targets produce valid dark-fantasy snapshots', () => {
  const cache = createChamberCacheLoot('oceanus', 3, () => 0.4);
  assert.equal(cache.title, 'Cofre Sumergido');
  assert.equal(cache.items.length, 2);

  const orb = createOrbInspectTarget('zeus', 'erebus');
  assert.equal(orb.kind, 'orb');
  assert.equal(orb.items[0].rarity, 'divine');
  assert.equal(orb.items[0].effect.openBoon, 'zeus');

  const pot = createPotInspectTarget('pot_0', 'fields');
  assert.equal(pot.kind, 'pot');
  assert.equal(pot.items[0].effect.breakPot, true);
});

test('applyLootItem updates player stats safely and aggregates satchel entries', () => {
  const state = newRun();
  state.hp = 60;
  state.mag = 40;
  const cache = createChamberCacheLoot('erebus', 2, () => 0.3);
  const res1 = applyLootItem(cache.items[0], state);
  assert.equal(state.mag, 66);
  assert.ok(res1[0].includes('+26 Magia'));

  applyLootItem(cache.items[0], state);
  assert.equal(state.mag, 92);
  assert.equal(state.satchel.length, 1);
  assert.equal(state.satchel[0].count, 2);

  applyLootItem(cache.items[1], state);
  assert.ok(state.mods.dmg > 0);
  assert.equal(state.hp, 68);
  assert.equal(state.satchel.length, 2);
});

test('pickHoveredTarget prioritizes unlooted high-priority interactables within cursor radius', () => {
  const picked = pickHoveredTarget(500, 400, [
    { id: 'pot_1', kind: 'pot', screenX: 505, screenY: 400, radius: 56, looted: false },
    { id: 'corpse_1', kind: 'corpse', screenX: 512, screenY: 404, radius: 64, looted: false },
    { id: 'corpse_old', kind: 'corpse', screenX: 500, screenY: 400, radius: 64, looted: true },
  ]);
  assert.ok(picked);
  assert.equal(picked.id, 'corpse_1');

  const miss = pickHoveredTarget(100, 100, [
    { id: 'corpse_1', kind: 'corpse', screenX: 512, screenY: 404, radius: 64, looted: false },
  ]);
  assert.equal(miss, null);
});
