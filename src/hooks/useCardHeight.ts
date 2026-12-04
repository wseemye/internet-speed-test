import { useLayoutEffect, useState } from 'react'

/** The card only has its own height on desktop; on phones it fills the screen. */
const DESKTOP = '(min-width: 600px) and (min-height: 560px)'

/**
 * Measures the card's content and returns that height, so the card can
 * transition to it. CSS cannot animate to `height: auto`, but it can
 * animate between two measured pixel heights. Give `measure` to the
 * content element as its ref.
 */
export function useCardHeight<T extends HTMLElement>() {
  const [el, measure] = useState<T | null>(null)
  const [height, setHeight] = useState<number | undefined>(undefined)

  useLayoutEffect(() => {
    if (!el) return
    const desktop = window.matchMedia(DESKTOP)
    const update = () => setHeight(desktop.matches ? el.getBoundingClientRect().height : undefined)
    const observer = new ResizeObserver(update)
    observer.observe(el)
    desktop.addEventListener('change', update)
    return () => {
      observer.disconnect()
      desktop.removeEventListener('change', update)
    }
  }, [el])

  return [measure, height] as const
}
