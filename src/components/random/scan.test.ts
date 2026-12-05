import { describe, expect, it } from 'vitest';
import { dialPosition, numberAt, scanPath } from './scan';

describe('dial maths', () => {
  it('maps episode numbers onto 0…1 and back', () => {
    expect(dialPosition(1, 241)).toBe(0);
    expect(dialPosition(241, 241)).toBe(1);
    expect(dialPosition(121, 241)).toBe(0.5);
    expect(dialPosition(5, 1)).toBe(0);
    for (const n of [1, 47, 200, 241]) expect(numberAt(dialPosition(n, 241), 241)).toBe(n);
  });

  it('sweeps to the far end first, then settles on the target', () => {
    expect(scanPath(0.5, 0.2)).toEqual({ keyframes: [0.5, 1, 0.2], times: [0, 0.5 / 1.3, 1] });
    expect(scanPath(0.3, 0.9)).toEqual({ keyframes: [0.3, 0, 0.9], times: [0, 0.25, 1] });
  });

  it('goes straight to the target when it already starts at the far end', () => {
    expect(scanPath(0, 0.8)).toEqual({ keyframes: [0, 0.8], times: [0, 1] });
  });
});
