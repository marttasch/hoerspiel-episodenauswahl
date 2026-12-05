import { describe, expect, it } from 'vitest';
import { dialPosition, numberAt, scanPath, WOBBLE } from './scan';

describe('dial maths', () => {
  it('maps episode numbers onto 0…1 and back', () => {
    expect(dialPosition(1, 241)).toBe(0);
    expect(dialPosition(241, 241)).toBe(1);
    expect(dialPosition(121, 241)).toBe(0.5);
    expect(dialPosition(5, 1)).toBe(0);
    for (const n of [1, 47, 200, 241]) expect(numberAt(dialPosition(n, 241), 241)).toBe(n);
  });

  it('sweeps straight to the target and wobbles around it', () => {
    const up = scanPath(0.2, 0.6);
    expect(up.keyframes[0]).toBe(0.2);
    expect(up.keyframes[1]).toBeCloseTo(0.6 + WOBBLE);
    expect(up.keyframes[2]).toBeCloseTo(0.6 - WOBBLE / 2);
    expect(up.keyframes[3]).toBeCloseTo(0.6 + WOBBLE / 5);
    expect(up.keyframes.at(-1)).toBe(0.6);
    expect(up.times).toEqual([0, 0.7, 0.82, 0.92, 1]);
    // Moving down, the first overshoot goes below the target.
    expect(scanPath(0.8, 0.3).keyframes[1]).toBeCloseTo(0.3 - WOBBLE);
  });

  it('never leaves the dial at its ends', () => {
    for (const p of scanPath(0.5, 1).keyframes) expect(p).toBeLessThanOrEqual(1);
    for (const p of scanPath(0.5, 0).keyframes) expect(p).toBeGreaterThanOrEqual(0);
  });
});
