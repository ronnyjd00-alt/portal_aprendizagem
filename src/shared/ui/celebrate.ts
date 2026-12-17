import confetti from 'canvas-confetti';
import { prefersReducedMotion } from '../theme/theme';

/** Confete para momentos importantes (fim do onboarding, fase concluída, meta batida). */
export function celebrate() {
  if (prefersReducedMotion()) return;
  const colors = ['#FFB547', '#3DD6C6', '#8F7CFF', '#FF8A3D', '#ffffff'];
  confetti({ particleCount: 90, spread: 75, origin: { y: 0.65 }, colors, disableForReducedMotion: true });
  setTimeout(() => confetti({ particleCount: 50, spread: 110, origin: { y: 0.6 }, colors, disableForReducedMotion: true }), 180);
}
