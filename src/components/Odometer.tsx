import { useEffect, useLayoutEffect, useRef } from 'react'
import { playOdometerTicks } from '../audio/brick'
import { odometerWheels } from '../logic/odometer'
import { rollMs, setOdometer, splitOdometer } from '../logic/roll'

type Props = {
  value: number
  decimals: number
  suffix?: string
  className?: string
  /** Roll up from 0 when the number first appears. */
  rollIn?: boolean
  /** Tick as the digits roll. */
  sound?: boolean
}

/** The number as shown: never negative, never NaN. */
const format = (value: number, decimals: number) =>
  (Number.isFinite(value) && value > 0 ? value : 0).toFixed(decimals)

/** Notches the digits pass going from one value to another, capped so a big jump stays brief. */
function notches(from: number, to: number, decimals: number): number {
  const a = odometerWheels(from, decimals)
  const b = odometerWheels(to, decimals)
  const byPlace = new Map(a.map((w) => [w.place, w.digit]))
  const moved = b.reduce((sum, w) => sum + Math.abs(w.digit - (byPlace.get(w.place) ?? 0)), 0)
  return Math.min(10, moved)
}

/** How many places differ between two shown numbers (what rolls). */
function changed(a: string, b: string): number {
  const n = Math.max(a.length, b.length)
  let count = 0
  for (let i = 1; i <= n; i++) if (a[a.length - i] !== b[b.length - i]) count++
  return count
}

/**
 * Shows a number with the odometer roll (src/logic/roll.ts, the same effect as on every other
 * site): when the value changes, each digit that changes drops out, blurring, as the new one
 * falls in from above, the ones first and the rest after, 50ms apart. Going down it rolls up.
 */
export function Odometer({ value, decimals, suffix, className, rollIn = false, sound = false }: Props) {
  const digits = useRef<HTMLSpanElement>(null)
  const last = useRef(rollIn ? 0 : value)

  // The digits are drawn by roll.ts, not by React: set them up once, at the starting value.
  useLayoutEffect(() => {
    const el = digits.current
    if (!el) return
    el.textContent = format(last.current, decimals)
    splitOdometer(el)
    // Only on mount: later values roll in through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Wait one frame so the number is on screen at its old value before it rolls.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const el = digits.current
      if (!el) return
      const from = format(last.current, decimals)
      const to = format(value, decimals)
      if (from !== to) {
        if (sound) {
          const count = notches(last.current, value, decimals)
          if (count > 0) playOdometerTicks(count, rollMs(changed(from, to)))
        }
        setOdometer(el, to, { dir: value >= last.current ? 1 : -1 })
      }
      last.current = value
    })
    return () => cancelAnimationFrame(frame)
  }, [value, decimals, sound])

  const text = `${format(value, decimals)}${suffix ?? ''}`

  return (
    <span className={`odometer ${className ?? ''}`}>
      <span className="visually-hidden">{text}</span>
      <span className="odometer__digits" aria-hidden="true">
        <span ref={digits} />
        {suffix && <span className="odometer__suffix">{suffix}</span>}
      </span>
    </span>
  )
}
