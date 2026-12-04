import { useEffect, useRef, useState } from 'react'

/** How quickly the shown value catches up with the target, in ms. */
const TIME_CONSTANT_MS = 250

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/**
 * Eases a noisy live value toward its target every frame, so the gauge
 * glides instead of jumping. With reduced motion it follows the target directly.
 */
export function useEasedValue(target: number): number {
  const [shown, setShown] = useState(target)
  const shownRef = useRef(target)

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
