import type { ReactNode } from 'react';

/**
 * Header of the list screens: a 48px top row (series logo or a text eyebrow),
 * level with the logo row on Zufall/Folge, then the big heading.
 */
export function PageHeading({ eyebrow, children }: { eyebrow?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col">
      <div className="flex h-12 items-center">
        {typeof eyebrow === 'string' ? (
          <span className="label text-[11px] tracking-[0.2em] text-muted">{eyebrow}</span>
        ) : (
          eyebrow
        )}
      </div>
      <h1 className="m-0 mt-1 text-[34px] leading-none tracking-[-0.02em]">{children}</h1>
    </div>
  );
}
