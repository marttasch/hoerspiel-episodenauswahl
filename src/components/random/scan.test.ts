import { describe, expect, it } from 'vitest';
import { dialPosition, nearestByNumber, numberAt, OVERSHOOT, scanPath } from './scan';

describe('dial maths', () => {
  it('maps episode numbers onto 0…1 and back', () => {
    expect(dialPosition(1, 241)).toBe(0);
    expect(dialPosition(241, 241)).toBe(1);
    expect(dialPosition(121, 241)).toBe(0.5);
    expect(dialPosition(5, 1)).toBe(0);
    for (const n of [1, 47, 200, 241]) expect(numberAt(dialPosition(n, 241), 241)).toBe(n);
  });

  it('finds the nearest numbered episode, the lower one on ties', () => {
    const eps = [{ number: 1 }, { number: 3 }, { number: 6 }, { number: null }];
    expect(nearestByNumber(eps, 3)?.number).toBe(3);
    expect(nearestByNumber(eps, 2)?.number).toBe(1);
    expect(nearestByNumber(eps, 5)?.number).toBe(6);
    expect(nearestByNumber(eps, 99)?.number).toBe(6);
    expect(nearestByNumber([{ number: null }], 1)).toBeUndefined();
  });

  it('starts at the current position and ends exactly on the target', () => {
    for (const [from, to] of [[0, 0.8], [0.9, 0.1], [0.5, 0.52], [0.3, 0.3]]) {
      const path = scanPath(from, to);
      expect(path.keyframes[0]).toBe(from);
      expect(path.keyframes.at(-1)).toBe(to);
      expect(path.times[0]).toBe(0);
      expect(path.times.at(-1)).toBe(1);
      expect(path.ease).toHaveLength(path.keyframes.length - 1);
      for (let i = 1; i < path.times.length; i++) expect(path.times[i]).toBeGreaterThan(path.times[i - 1]);
    }
  });

  it('moves to the target in one go, without stopping on the way', () => {
    const k = scanPath(0.1, 0.9).keyframes;
    expect(k[1]).toBeCloseTo(0.9 + OVERSHOOT);
    for (let i = 1; i < k.length; i++) expect(k[i]).not.toBe(k[i - 1]);
  });

  it('fine-tunes around the target with shrinking steps', () => {
    const up = scanPath(0.2, 0.6).keyframes.slice(1).map((p) => p - 0.6);
    expect(up[0]).toBeGreaterThan(0);
    expect(up[1]).toBeLessThan(0);
    expect(up[2]).toBeGreaterThan(0);
    for (let i = 1; i < up.length; i++) expect(Math.abs(up[i])).toBeLessThan(Math.abs(up[i - 1]));
    expect(scanPath(0.8, 0.3).keyframes[1]).toBeCloseTo(0.3 - OVERSHOOT);
  });

  it('takes 1.5 to 2.2 seconds, longer for longer scans', () => {
    expect(scanPath(0.4, 0.4).duration).toBeCloseTo(1.5);
    expect(scanPath(0, 1).duration).toBeCloseTo(2.2);
    expect(scanPath(0.2, 0.7).duration).toBeCloseTo(1.85);
  });

  it('never leaves the dial at its ends', () => {
    for (const p of scanPath(0.5, 1).keyframes) expect(p).toBeLessThanOrEqual(1);
    for (const p of scanPath(0.5, 0).keyframes) expect(p).toBeGreaterThanOrEqual(0);
  });
});
