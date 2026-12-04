import { useEffect, useRef, useState } from 'react'

/** How quickly the shown value catches up with the target, in ms. */
const TIME_CONSTANT_MS = 250

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/**
 * Eases a noisy live value toward its target every frame, so the gauge
 * glides instead of jumping. `initial` lets a value roll in from somewhere else,
 * such as 0. With reduced motion it follows the target directly.
 */
export function useEasedValue(target: number, initial: number = target): number {
  const [shown, setShown] = useState(initial)
  const shownRef = useRef(initial)

  const reduced = prefersReducedMotion()

  useEffect(() => {
    if (reduced) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = now - last
      last = now
      const gap = target - shownRef.current
      if (Math.abs(gap) < 0.05) {
        shownRef.current = target
        setShown(target)
        return
      }
      shownRef.current += gap * (1 - Math.exp(-dt / TIME_CONSTANT_MS))
      setShown(shownRef.current)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, reduced])

  return reduced ? target : shown
}
