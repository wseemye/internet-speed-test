import { useEffect, useState } from 'react'
import type { Remaining } from './useSpeedTest'

/** Counts the estimate down between engine updates, so the time left keeps moving. */
export function useCountdown(remaining: Remaining | null): number | null {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (!remaining) return
    const timer = window.setInterval(() => setNow(performance.now()), 500)
    return () => window.clearInterval(timer)
  }, [remaining])
  if (!remaining) return null
  return Math.max(0, remaining.ms - Math.max(0, now - remaining.at))
}
