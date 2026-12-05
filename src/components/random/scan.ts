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

/**
 * Needle path of a scan from `from` to `to` (both 0…1): it first runs to the
 * dial end farther away from the target, then sweeps back and settles there,
 * like a radio's station search. `times` split the duration by distance.
 */
export function scanPath(from: number, to: number): ScanPath {
  const edge = to >= 0.5 ? 0 : 1;
  const first = Math.abs(edge - from);
  const second = Math.abs(to - edge);
  if (first < 0.02 || first + second === 0) return { keyframes: [from, to], times: [0, 1] };
  return { keyframes: [from, edge, to], times: [0, first / (first + second), 1] };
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
