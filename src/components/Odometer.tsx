import { Fragment, useEffect, useRef, useState } from 'react'
import { playOdometerTicks } from '../audio/brick'
import { odometerWheels } from '../logic/odometer'

// Highest digit on top: counting up rolls each wheel down, counting down rolls it up.
const DIGITS = ['9', '8', '7', '6', '5', '4', '3', '2', '1', '0']

type Props = {
  value: number
  decimals: number
  suffix?: string
  className?: string
  /** Roll up from 0 when the number first appears. */
  rollIn?: boolean
  /** Tick as the wheels roll. */
  sound?: boolean
}

/** How long a roll takes, matching .odometer__strip in App.css. */
const ROLL_MS = 1400

/** Notches the wheels pass going from one value to another, capped so a big jump stays brief. */
function notches(from: number, to: number, decimals: number): number {
  const a = odometerWheels(from, decimals)
  const b = odometerWheels(to, decimals)
  const byPlace = new Map(a.map((w) => [w.place, w.digit]))
  const moved = b.reduce((sum, w) => sum + Math.abs(w.digit - (byPlace.get(w.place) ?? 0)), 0)
  return Math.min(10, moved)
}

/**
 * Shows a number as digit wheels. When the value changes, each wheel glides
 * to its new digit with a long, soft ease (see .odometer__strip in App.css).
 */
export function Odometer({ value, decimals, suffix, className, rollIn = false, sound = false }: Props) {
  const [shown, setShown] = useState(rollIn ? 0 : value)
  const lastValue = useRef(rollIn ? 0 : value)

  // Wait one frame so the wheels are on screen at 0 before they roll.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (sound) {
        const count = notches(lastValue.current, value, decimals)
        if (count > 0) playOdometerTicks(count, ROLL_MS)
      }
      lastValue.current = value
      setShown(value)
    })
    return () => cancelAnimationFrame(frame)
  }, [value, decimals, sound])

  const wheels = odometerWheels(shown, decimals)
  const text = `${Math.max(0, value).toFixed(decimals)}${suffix ?? ''}`

  return (
    <span className={`odometer ${className ?? ''}`}>
      <span className="visually-hidden">{text}</span>
      <span className="odometer__wheels" aria-hidden="true">
        {wheels.map((wheel) => (
          <Fragment key={wheel.place}>
            <span className="odometer__wheel">
              <span
                className="odometer__strip"
                style={{
                  transform: `translateY(${(-(9 - wheel.digit) / DIGITS.length) * 100}%)`,
                  // Higher places settle a touch later, so the number lands right to left.
                  transitionDelay: `${wheel.place * 40}ms`,
                }}
              >
                {DIGITS.map((digit) => (
                  <span key={digit} className="odometer__digit">
                    {digit}
                  </span>
                ))}
              </span>
            </span>
            {decimals > 0 && wheel.place === decimals && <span className="odometer__point">.</span>}
          </Fragment>
        ))}
        {suffix && <span className="odometer__suffix">{suffix}</span>}
      </span>
    </span>
  )
}
