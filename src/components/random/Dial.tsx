import type { Ref } from 'react';

const TICK_STEP = 5;
const MAJOR_STEP = 25;

/**
 * Slim radio dial ("Suchlauf") from 1 to `max` with a needle. Decorative –
 * the pick is announced elsewhere. The needle layer spans the whole dial, so
 * `translateX(p * 100%)` puts the needle at position p (transform only).
 */
export function Dial({
  max,
  position,
  needleRef,
}: {
  max: number;
  /** Needle position 0…1 when not scanning. */
  position: number;
  needleRef?: Ref<HTMLDivElement>;
}) {
  const ticks: { n: number; major: boolean }[] = [];
  for (let n = 1; n <= max; n += TICK_STEP) ticks.push({ n, major: (n - 1) % MAJOR_STEP === 0 });
  const left = (n: number) => `${max <= 1 ? 0 : ((n - 1) / (max - 1)) * 100}%`;

  return (
    <div aria-hidden="true" className="flex flex-col gap-1">
      <div className="relative h-[22px]">
        <span className="absolute inset-x-0 bottom-0 h-px bg-(--tick-minor)" />
        {ticks.map(({ n, major }) => (
          <span
            key={n}
            className={
              major
                ? 'absolute bottom-0 h-3 w-px bg-(--tick-major)'
                : 'absolute bottom-0 h-1.5 w-px bg-(--tick-minor)'
            }
            style={{ left: left(n) }}
          />
        ))}
        <div
          ref={needleRef}
          data-testid="dial-needle"
          // Shifted right by up to the dial's width: must never catch taps meant
          // for the scan button next to the dial.
          className="pointer-events-none absolute inset-0 will-change-transform"
          style={{ transform: `translateX(${position * 100}%)` }}
        >
          <span className="absolute bottom-0 left-0 -ml-px h-[22px] w-0.5 bg-accent shadow-[0_0_10px_1px_color-mix(in_srgb,var(--accent)_60%,transparent)]" />
        </div>
      </div>
      <div className="flex justify-between font-display text-[10px] font-medium tracking-[0.12em] text-muted">
        <span>1</span>
        <span>SUCHLAUF</span>
        <span>{max}</span>
      </div>
    </div>
  );
}
