/** Dial position (0…1) of episode `number` on a dial from 1 to `max`. */
export function dialPosition(number: number, max: number): number {
  if (max <= 1) return 0;
  return Math.min(Math.max((number - 1) / (max - 1), 0), 1);
}

/** Episode number under dial position `p` (may not exist in the data). */
export function numberAt(p: number, max: number): number {
  return Math.round(1 + p * (Math.max(max, 1) - 1));
}

export interface ScanPath {
  keyframes: number[];
  times: number[];
}

/** Overshoot of the first wobble, as a share of the dial width. */
export const WOBBLE = 0.025;

const clamp01 = (p: number) => Math.min(Math.max(p, 0), 1);

/**
 * Needle path of a scan from `from` to `to` (both 0…1): it sweeps straight
 * to the target, overshoots a little and wobbles back and forth with
 * shrinking amplitude before it stops, like a tuning needle settling.
 * The sweep takes 70 % of the time, the wobble the rest.
 */
export function scanPath(from: number, to: number): ScanPath {
  const dir = to >= from ? 1 : -1;
  const wobble = [1, -0.5, 0.2].map((f) => clamp01(to + dir * f * WOBBLE));
  return {
    keyframes: [from, ...wobble, to],
    times: [0, 0.7, 0.82, 0.92, 1],
  };
}

/**
 * Start loading an image and resolve once it is decoded, failed, or after
 * `timeoutMs` – whichever comes first. Never rejects.
 */
export function preloadImage(src: string, timeoutMs = 2500): Promise<void> {
  if (typeof Image === 'undefined') return Promise.resolve();
  const img = new Image();
  img.src = src;
  if (typeof img.decode !== 'function') return Promise.resolve();
  return Promise.race([
    img.decode().catch(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}
