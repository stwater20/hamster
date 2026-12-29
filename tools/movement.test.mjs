import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.matchMedia = () => ({ matches: true });
const { movementYaw } = await import('../js/input.js');

test('manual movement projects back to the same screen direction at every camera angle', () => {
  for (const yaw of [0, -.19, .68, Math.PI / 2, Math.PI, 3 * Math.PI / 2, 9.7]) {
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) {
      const len = Math.hypot(x, y);
      if (!len) continue;
      const angle = movementYaw(x, y, yaw);
      const dx = Math.sin(angle), dz = Math.cos(angle);
      const right = dx * Math.cos(yaw) - dz * Math.sin(yaw);
      const forward = -dx * Math.sin(yaw) - dz * Math.cos(yaw);
      assert.ok(Math.abs(right - x / len) < 1e-8);
      assert.ok(Math.abs(forward - y / len) < 1e-8);
    }
  }
});
