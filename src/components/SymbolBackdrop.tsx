import { useLayoutEffect, useRef, useState } from 'react';

/** White/red/blue like the question marks of the DDF logos. */
const logoStyles = [
  { color: 'transparent', WebkitTextStroke: '2px var(--glyph-1)' },
  { color: 'var(--glyph-2)' },
  { color: 'transparent', WebkitTextStroke: '2px var(--glyph-3)' },
] as const;

/** Any other series: outlines, the middle glyph filled with the accent colour. */
const accentStyles = [
  { color: 'transparent', WebkitTextStroke: '2px var(--glyph-1)' },
  { color: 'color-mix(in srgb, var(--accent) 80%, transparent)' },
  { color: 'transparent', WebkitTextStroke: '2px var(--glyph-1)' },
] as const;

/**
 * The series symbol (e.g. "???") as giant background glyphs: outlined,
 * filled, outlined – coloured like the series logos (`colors="logo"`), all
 * outlined (`colors="outline"`, e.g. Fünf Freunde's "5") or with the accent
 * colour. Anchored to the top right of the app column; wide symbols are
 * scaled down to fit it, so every glyph stays visible on every page (the
 * third "!" of Die drei !!! used to be clipped away, TKKG's first "T" too).
 */
export function SymbolBackdrop({ symbol, colors }: { symbol: string; colors?: 'logo' | 'outline' }) {
  // By default a single glyph is filled, not just outlined.
  const glyphStyles =
    colors === 'logo'
      ? logoStyles
      : colors === 'outline'
        ? [accentStyles[0]]
        : symbol.length === 1
          ? [accentStyles[1]]
          : accentStyles;

  const rowRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  // Shrink the row (around its right edge) until the whole symbol fits the
  // column. Measured rather than estimated per glyph, so any symbol and any
  // width works. Re-fit once the display font has loaded (fallback fonts
  // measure differently) and when the column is resized. The bounding rect
  // is divided by the transform the element carries at that moment (read
  // back from the DOM, not from our state — the DOM may lag a commit), so
  // repeated fits converge instead of chasing their own tail.
  useLayoutEffect(() => {
    const row = rowRef.current;
    const clip = row?.parentElement;
    if (!row || !clip) return;
    const appliedScale = () => {
      // "matrix(a, b, c, d, e, f)" – a is the x scale ("none" = 1).
      const matrix = getComputedStyle(row).transform;
      if (!matrix || matrix === 'none') return 1;
      const a = Number(matrix.slice(matrix.indexOf('(') + 1).split(',')[0]);
      return Number.isFinite(a) && a !== 0 ? a : 1;
    };
    const fit = () => {
      const available = clip.clientWidth;
      const width = row.getBoundingClientRect().width / appliedScale();
      if (available === 0 || width === 0) return;
      setScale(Math.min(1, available / width));
    };
    fit();
    void document.fonts?.ready.then(fit);
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(fit);
      observer.observe(clip);
      return () => observer.disconnect();
    }
  }, [symbol]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      <div
        ref={rowRef}
        className="absolute top-[70px] right-0 flex font-display text-[330px] leading-[0.8] font-bold tracking-[-0.06em]"
        style={{ transform: `scale(${scale})`, transformOrigin: '100% 0' }}
      >
        {Array.from(symbol).map((char, i) => (
          <span key={i} style={glyphStyles[i % glyphStyles.length]}>
            {char}
          </span>
        ))}
      </div>
    </div>
  );
}
