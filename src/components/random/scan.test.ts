import { describe, expect, it } from 'vitest';
import { dialPosition, numberAt, OVERSHOOT, scanPath } from './scan';

describe('dial maths', () => {
  it('maps episode numbers onto 0…1 and back', () => {
    expect(dialPosition(1, 241)).toBe(0);
    expect(dialPosition(241, 241)).toBe(1);
    expect(dialPosition(121, 241)).toBe(0.5);
    expect(dialPosition(5, 1)).toBe(0);
    for (const n of [1, 47, 200, 241]) expect(numberAt(dialPosition(n, 241), 241)).toBe(n);
  });

  const fixed = () => 0.5;

  it('starts at the current position and ends exactly on the target', () => {
    for (const [from, to] of [[0, 0.8], [0.9, 0.1], [0.5, 0.52], [0.3, 0.3]]) {
      const path = scanPath(from, to, fixed);
      expect(path.keyframes[0]).toBe(from);
      expect(path.keyframes.at(-1)).toBe(to);
      expect(path.times[0]).toBe(0);
      expect(path.times.at(-1)).toBe(1);
      expect(path.ease).toHaveLength(path.keyframes.length - 1);
      for (let i = 1; i < path.times.length; i++) expect(path.times[i]).toBeGreaterThan(path.times[i - 1]);
    }
  });

  it('catches stations on the way, more on longer scans', () => {
    const holds = (from: number, to: number) => {
      const k = scanPath(from, to, fixed).keyframes;
      return k.filter((p, i) => i > 0 && p === k[i - 1]).length;
    };
    expect(holds(0, 0.9)).toBe(2);
    expect(holds(0.2, 0.45)).toBe(1);
    expect(holds(0.5, 0.55)).toBe(0);
  });

  it('runs a little past the target and tunes back', () => {
    const up = scanPath(0.2, 0.6, fixed).keyframes;
    expect(up.at(-3)).toBeCloseTo(0.6 + OVERSHOOT);
    expect(up.at(-2)).toBeLessThan(0.6);
    const down = scanPath(0.8, 0.3, fixed).keyframes;
    expect(down.at(-3)).toBeCloseTo(0.3 - OVERSHOOT);
  });

  it('moves only towards the target until the overshoot', () => {
    const k = scanPath(0.1, 0.9, () => 0.9).keyframes;
    for (let i = 1; i < k.length - 2; i++) expect(k[i]).toBeGreaterThanOrEqual(k[i - 1]);
  });

  it('takes longer for longer scans', () => {
    expect(scanPath(0, 1, fixed).duration).toBeGreaterThan(scanPath(0.4, 0.5, fixed).duration);
    expect(scanPath(0, 1, fixed).duration).toBeLessThan(2);
  });

  it('never leaves the dial at its ends', () => {
    for (const p of scanPath(0.5, 1).keyframes) expect(p).toBeLessThanOrEqual(1);
    for (const p of scanPath(0.5, 0).keyframes) expect(p).toBeGreaterThanOrEqual(0);
  });
});
