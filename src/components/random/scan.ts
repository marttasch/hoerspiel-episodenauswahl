/** Dial position (0…1) of episode `number` on a dial from 1 to `max`. */
export function dialPosition(number: number, max: number): number {
  if (max <= 1) return 0;
  return Math.min(Math.max((number - 1) / (max - 1), 0), 1);
}

/** Episode number under dial position `p` (may not exist in the data). */
export function numberAt(p: number, max: number): number {
  return Math.round(1 + p * (Math.max(max, 1) - 1));
}

/**
 * Episode closest to `number` among those with a number (ties: the lower
 * one). Used when the dial is dragged onto a gap in the numbering.
 */
export function nearestByNumber<T extends { number: number | null }>(
  episodes: readonly T[],
  number: number,
): T | undefined {
  let best: T | undefined;
  for (const e of episodes) {
    if (e.number == null) continue;
    const d = Math.abs(e.number - number);
    const bestD = best ? Math.abs(best.number! - number) : Infinity;
    if (d < bestD || (d === bestD && e.number < best!.number!)) best = e;
  }
  return best;
}

type Ease = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut';

export interface ScanPath {
  /** Needle positions 0…1. */
  keyframes: number[];
  /** Start time of each keyframe as a share of `duration` (0…1). */
  times: number[];
  /** Easing of each segment (one fewer than keyframes). */
  ease: Ease[];
  /** Total duration in seconds. */
  duration: number;
}

/** How far the needle runs past the target before fine-tuning (share of the dial). */
export const OVERSHOOT = 0.012;

/** Seconds of the fine-tuning at the end. */
const FINE_TUNE = 0.55;

const clamp01 = (p: number) => Math.min(Math.max(p, 0), 1);

/**
 * Needle path of a scan from `from` to `to` (both 0…1), like tuning a radio:
 * one smooth move to the target that runs a little past it, then a slow
 * fine-tune back and forth with shrinking steps before it stops.
 * Takes 1.5 s for a short scan and up to 2.2 s across the whole dial.
 */
export function scanPath(from: number, to: number): ScanPath {
  const distance = Math.abs(to - from);
  const dir = to >= from ? 1 : -1;
  const duration = 1.5 + 0.7 * distance;
  const move = duration - FINE_TUNE;

  const keyframes = [
    from,
    clamp01(to + dir * OVERSHOOT), // main move, a little past the target
    clamp01(to - dir * OVERSHOOT * 0.4), // fine-tune back
    clamp01(to + dir * OVERSHOOT * 0.12),
    to,
  ];
  const durations = [move, 0.24, 0.17, 0.14];
  const ease: Ease[] = ['easeInOut', 'easeInOut', 'easeInOut', 'easeOut'];

  const times = [0];
  for (const d of durations) times.push(times[times.length - 1] + d / duration);
  times[times.length - 1] = 1;
  return { keyframes, times, ease, duration };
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
