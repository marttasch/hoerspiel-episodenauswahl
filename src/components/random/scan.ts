/** Dial position (0…1) of episode `number` on a dial from 1 to `max`. */
export function dialPosition(number: number, max: number): number {
  if (max <= 1) return 0;
  return Math.min(Math.max((number - 1) / (max - 1), 0), 1);
}

/** Episode number under dial position `p` (may not exist in the data). */
export function numberAt(p: number, max: number): number {
  return Math.round(1 + p * (Math.max(max, 1) - 1));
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

/** How far the needle runs past the target before tuning back (share of the dial). */
export const OVERSHOOT = 0.012;

const clamp01 = (p: number) => Math.min(Math.max(p, 0), 1);

/** Seconds a move over `distance` (share of the dial) takes. */
const moveTime = (distance: number) => 0.12 + 0.55 * distance;

/**
 * Needle path of a scan from `from` to `to` (both 0…1), modelled on a radio
 * seeking a station: the needle speeds up and slows down between stations,
 * briefly catches one or two stations on the way (longer scans), then runs a
 * little past the target and tunes back onto it. `random` (0…1) varies where
 * and how long it stops; inject it for tests.
 */
export function scanPath(from: number, to: number, random: () => number = Math.random): ScanPath {
  const distance = Math.abs(to - from);
  const dir = to >= from ? 1 : -1;
  const along = (f: number) => clamp01(from + dir * distance * f);

  // Stations caught on the way, as a share of the distance.
  const stops =
    distance > 0.35
      ? [0.2 + 0.2 * random(), 0.55 + 0.2 * random()]
      : distance > 0.12
        ? [0.3 + 0.4 * random()]
        : [];

  const keyframes = [from];
  const durations: number[] = [];
  const ease: Ease[] = [];
  const add = (position: number, seconds: number, e: Ease) => {
    durations.push(seconds);
    ease.push(e);
    keyframes.push(position);
  };

  let at = from;
  for (const f of stops) {
    const station = along(f);
    add(station, moveTime(Math.abs(station - at)), 'easeInOut');
    add(station, 0.12 + 0.1 * random(), 'linear'); // holds on the station, moves on
    at = station;
  }
  const past = clamp01(to + dir * OVERSHOOT);
  add(past, moveTime(Math.abs(past - at)), 'easeOut');
  add(clamp01(to - dir * OVERSHOOT * 0.25), 0.2, 'easeInOut');
  add(to, 0.16, 'easeInOut');

  const duration = durations.reduce((a, b) => a + b, 0);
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
