import { useEffect, useState } from 'react'
import { findVisitorPlace, placeFromQuery, type VisitorPlace } from '../logic/place'

/**
 * Looks up the visitor's city once, on page load, so the request can't skew a
 * test. A `?place=Brooklyn,NY` preview wins over the lookup.
 */
export function useVisitorPlace(): VisitorPlace | null {
  const [preview] = useState(() => placeFromQuery(window.location.search))
  const [place, setPlace] = useState<VisitorPlace | null>(null)
  useEffect(() => {
    if (preview) return
    const controller = new AbortController()
    findVisitorPlace(controller.signal).then((found) => {
      if (!controller.signal.aborted && found) setPlace(found)
    })
    return () => controller.abort()
  }, [preview])
  return preview ?? place
}
