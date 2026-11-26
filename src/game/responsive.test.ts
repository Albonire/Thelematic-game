import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeResponsiveLayout,
  computeJoystickVector,
  detectTouchEnvironment,
} from './responsive';

test('computeResponsiveLayout classifies desktop, tablet, mobile portrait, and mobile landscape accurately', () => {
  const desktop = computeResponsiveLayout(1440, 900, false);
  assert.equal(desktop.mode, 'desktop');
  assert.equal(desktop.isCompact, false);
  assert.equal(desktop.barsPosition, 'bottom-left');
  assert.equal(desktop.showDesktopSkillRail, true);
  assert.equal(desktop.boonLayout, 'row');
  assert.equal(desktop.dialogueLayout, 'side');
  assert.ok(desktop.cameraZoom >= 0.86 && desktop.cameraZoom <= 1.05);

  const phoneP = computeResponsiveLayout(390, 844, true);
  assert.equal(phoneP.mode, 'mobile-portrait');
  assert.equal(phoneP.isCompact, true);
  assert.equal(phoneP.isPortrait, true);
  assert.equal(phoneP.barsPosition, 'top-left');
  assert.equal(phoneP.showDesktopSkillRail, false);
  assert.equal(phoneP.boonLayout, 'column');
  assert.equal(phoneP.dialogueLayout, 'stacked');
  assert.ok(phoneP.cameraZoom >= 0.5 && phoneP.cameraZoom <= 0.68);

  const phoneL = computeResponsiveLayout(844, 390, true);
  assert.equal(phoneL.mode, 'mobile-landscape');
  assert.equal(phoneL.isCompact, true);
  assert.equal(phoneL.isPortrait, false);
  assert.equal(phoneL.barsPosition, 'top-left');
  assert.equal(phoneL.showDesktopSkillRail, false);
  assert.ok(phoneL.cameraZoom >= 0.52 && phoneL.cameraZoom <= 0.72);
});

test('computeJoystickVector applies deadzone, radial clamp, and outer-ring sprint', () => {
  const idle = computeJoystickVector(3, 2, 56, 0.14);
  assert.equal(idle.mx, 0);
  assert.equal(idle.my, 0);
  assert.equal(idle.sprint, false);

  const mid = computeJoystickVector(34, 0, 56, 0.14);
  assert.ok(mid.mx > 0.45 && mid.mx < 0.7);
  assert.equal(mid.my, 0);
  assert.equal(mid.sprint, false);

  const maxPush = computeJoystickVector(120, 0, 56, 0.14);
  assert.ok(Math.abs(maxPush.mx - 1) < 1e-6);
  assert.equal(maxPush.knobX, 56);
  assert.equal(maxPush.sprint, true);
});

test('detectTouchEnvironment enables touch on coarse pointers, narrow screens, or explicit query param', () => {
  assert.equal(detectTouchEnvironment(1440, 900, false, 0, false), false);
  assert.equal(detectTouchEnvironment(1440, 900, false, 0, true), true);
  assert.equal(detectTouchEnvironment(390, 844, false, 0, false), true);
  assert.equal(detectTouchEnvironment(1024, 768, true, 5, false), true);
});
