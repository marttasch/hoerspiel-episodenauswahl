/**
 * Blurred, enlarged copy of the cover behind the top of the page, fading
 * into the background. Purely decorative.
 */
export function CoverBackdrop({ src }: { src: string }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-[-1.25rem] top-[-3.5rem] h-[460px] overflow-hidden"
    >
      <img
        src={src}
        alt=""
        decoding="async"
        className="absolute inset-[-40px] size-[calc(100%+80px)] object-cover opacity-(--backdrop-opacity) blur-[40px] saturate-[1.3]"
      />
      <div className="absolute inset-x-0 top-[160px] bottom-0 bg-linear-to-b from-transparent to-bg" />
    </div>
  );
}
