/**
 * Scrim - a soft legibility wash between the moving ink and the text.
 *
 * Deliberately NOT a hard box: it's a pair of gentle gradients (a top-and-
 * bottom vertical darkening plus a faint radial vignette) that keep text
 * readable as the ink shifts underneath, without ever hiding the artwork.
 *
 * Sits above the ink (-z-10) but below content: fixed at z-0 via the parent.
 */
export default function Scrim() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-[5]" aria-hidden="true">
      {/* Vertical wash: a touch darker at top (hero) and bottom (footer). */}
      <div className="absolute inset-0 bg-gradient-to-b from-sumi-900/55 via-sumi-900/20 to-sumi-900/70" />
      {/* Soft centre-out vignette to settle the edges. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 90% at 50% 35%, transparent 40%, rgba(8,8,10,0.45) 100%)",
        }}
      />
    </div>
  );
}
