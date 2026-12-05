const glyphStyles = [
  { color: 'transparent', WebkitTextStroke: '2px var(--glyph-1)' },
  { color: 'var(--glyph-2)' },
  { color: 'transparent', WebkitTextStroke: '2px var(--glyph-3)' },
] as const;

/**
 * The series symbol (e.g. "???") as giant background glyphs: outlined,
 * filled, outlined – coloured like the question marks of the series logos.
 * Positioned against the app column and clipped to it.
 */
export function SymbolBackdrop({ symbol }: { symbol: string }) {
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
