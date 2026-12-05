import type { ReactNode } from 'react';

/** Eyebrow label + big heading, as on the mockups' list screens. */
export function PageHeading({ eyebrow, children }: { eyebrow?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      {eyebrow && <span className="label text-[11px] tracking-[0.2em] text-muted">{eyebrow}</span>}
      <h1 className="m-0 text-[40px] leading-none tracking-[-0.02em]">{children}</h1>
    </div>
  );
}
