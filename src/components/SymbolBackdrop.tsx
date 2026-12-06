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
 * colour. Positioned against the app column and clipped to it.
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
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      <div className="absolute top-[70px] -right-[70px] flex font-display text-[330px] leading-[0.8] font-bold tracking-[-0.06em]">
        {Array.from(symbol).map((char, i) => (
          <span key={i} style={glyphStyles[i % glyphStyles.length]}>
            {char}
          </span>
        ))}
      </div>
    </div>
  );
}
