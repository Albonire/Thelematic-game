import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createRoomTransition,
  startRoomFadeOut,
  startRoomFadeIn,
  stepRoomTransition,
} from './transition';

test('room transition fades to full black, triggers build only at alpha=1, then fades back in', () => {
  const tr = createRoomTransition({
    fadeOutSec: 0.3,
    preBuildHoldSec: 0.06,
    postBuildHoldSec: 0.08,
    fadeInSec: 0.4,
  });

  assert.equal(startRoomFadeOut(tr), true);
  // Re-entrancy guard rejects double trigger
  assert.equal(startRoomFadeOut(tr), false);

  let buildCount = 0;
  let buildAlpha = -1;
  let finishedCount = 0;
  let maxAlpha = 0;

  for (let i = 0; i < 80; i++) {
    const res = stepRoomTransition(tr, 0.02);
    maxAlpha = Math.max(maxAlpha, res.alpha);
    if (res.shouldBuild) {
      buildCount += 1;
      buildAlpha = res.alpha;
    }
    if (res.finished) finishedCount += 1;
  }

  assert.equal(buildCount, 1, 'procedural chamber build must fire exactly once');
  assert.equal(buildAlpha, 1, 'build must fire strictly while screen is solid black');
  assert.equal(maxAlpha, 1);
  assert.equal(finishedCount, 1);
  assert.equal(tr.phase, 'idle');
  assert.equal(tr.alpha, 0);
});

test('startRoomFadeIn reveals smoothly from solid black to transparent', () => {
  const tr = createRoomTransition();
  startRoomFadeIn(tr);
  assert.equal(tr.alpha, 1);
  assert.equal(tr.phase, 'fadeIn');

  let prev = 1;
  for (let i = 0; i < 40; i++) {
    const res = stepRoomTransition(tr, 0.02);
    assert.ok(res.alpha <= prev + 1e-6, 'fadeIn alpha must decrease monotonically');
    prev = res.alpha;
  }
  assert.equal(tr.phase, 'idle');
  assert.equal(tr.alpha, 0);
});
