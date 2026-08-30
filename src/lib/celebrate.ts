/**
 * A short, satisfying confetti celebration fired when a practice line is
 * completed. Purely visual, no state, no return value.
 */
import confetti from 'canvas-confetti';

const PALETTE = ['#81B64C', '#EBECD0', '#FFD54F', '#FFFFFF'];

/** Fire a ~1.5s confetti sequence: a center burst then two side cannons. */
export function celebrate(): void {
  try {
    confetti({
      particleCount: 90,
      spread: 75,
      startVelocity: 45,
      origin: { x: 0.5, y: 0.6 },
      colors: PALETTE,
      ticks: 200,
      zIndex: 9999,
    });

    window.setTimeout(() => {
      try {
        confetti({
          particleCount: 55,
          angle: 60,
          spread: 60,
          startVelocity: 55,
          origin: { x: 0, y: 0.75 },
          colors: PALETTE,
          ticks: 220,
          zIndex: 9999,
        });
      } catch {
        // Confetti unavailable — silently no-op.
      }
    }, 350);

    window.setTimeout(() => {
      try {
        confetti({
          particleCount: 55,
          angle: 120,
          spread: 60,
          startVelocity: 55,
          origin: { x: 1, y: 0.75 },
          colors: PALETTE,
          ticks: 220,
          zIndex: 9999,
        });
      } catch {
        // Confetti unavailable — silently no-op.
      }
    }, 550);
  } catch {
    // Confetti unavailable (e.g. canvas blocked) — silently no-op.
  }
}
