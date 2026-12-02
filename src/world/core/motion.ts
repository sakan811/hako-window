/** Mirrors the OS "reduce motion" preference. Read it in frames; calm effects down when `reduced` is true. */
export const motion = { reduced: false }

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  motion.reduced = mq.matches
  mq.addEventListener('change', (e) => {
    motion.reduced = e.matches
  })
}
