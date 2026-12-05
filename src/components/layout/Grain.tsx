/** Full-screen film grain overlay (decorative). */
export function Grain() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 bg-[url('/textures/grain.png')] bg-repeat mix-blend-overlay"
      style={{ opacity: 'var(--grain-opacity)' }}
    />
  );
}
