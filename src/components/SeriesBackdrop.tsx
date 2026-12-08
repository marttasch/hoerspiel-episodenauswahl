import { useResolvedTheme } from '@/hooks';
import type { SeriesConfig } from '@/types';
import { SymbolBackdrop } from './SymbolBackdrop';

/**
 * Page background behind the hero: the series symbol as giant glyphs
 * (default), or the blurred image a series configures instead of a glyph
 * (`backdrop: { type: 'image' }`) — Asterix's official lettering, whose
 * look a single "*" cannot carry.
 */
export function SeriesBackdrop({ series }: { series: SeriesConfig }) {
  if (series.backdrop?.type === 'image') return <BackdropImage src={series.backdrop.src} />;
  if (series.backdrop?.type === 'logo' && series.logo) return <BackdropLogo logo={series.logo} />;
  return <SymbolBackdrop symbol={series.symbol} colors={series.symbolColors} />;
}

/**
 * A series image as the page background: scaled to cover, heavily blurred
 * and dimmed toward the page colour, so cover, meta line and title stay
 * readable in both themes. Oversized (inset) so the blur never shows an
 * edge, anchored right where the interesting part of the image sits.
 */
function BackdropImage({ src }: { src: string }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      <img
        src={src}
        alt=""
        className="absolute -inset-24 h-[calc(100%+12rem)] w-[calc(100%+12rem)] object-cover object-right blur-3xl"
      />
      {/* Scrim toward the page colour: in dark mode the glow stays, in light
          mode the dark band mostly fades into the page. */}
      <div className="absolute inset-0 bg-bg/70 dark:bg-bg/45" />
    </div>
  );
}

/**
 * The series logo as the page background, unblurred: spans the column at
 * the height of the glyph backdrop, faded so cover and title stay readable.
 */
function BackdropLogo({ logo }: { logo: NonNullable<SeriesConfig['logo']> }) {
  const resolved = useResolvedTheme();
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      <img
        src={resolved === 'dark' ? logo.onDark : logo.onLight}
        alt=""
        className="absolute top-[70px] right-2 left-2 mx-auto h-auto max-h-[300px] w-[calc(100%-1rem)] object-contain object-top opacity-45 dark:opacity-40"
      />
    </div>
  );
}
