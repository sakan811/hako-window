import { useSettings } from './settings'

/**
 * Calm mode: on when the OS asks to reduce motion, or when the visitor turns on the "calm motion" setting.
 * Read `reduced` in frames and calm effects down; `system` is the OS preference alone. The root element gets
 * the `calm-motion` class for the HUD's CSS.
 */
export const motion = { reduced: false, system: false }

function apply(): void {
  motion.reduced = motion.system || useSettings.getState().calmMotion
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('calm-motion', motion.reduced)
}

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  motion.system = mq.matches
  mq.addEventListener('change', (e) => {
    motion.system = e.matches
    apply()
  })
}
apply()
useSettings.subscribe(apply)
