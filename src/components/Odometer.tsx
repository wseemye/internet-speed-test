import { Fragment, useEffect, useState } from 'react'
import { odometerWheels } from '../logic/odometer'

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

type Props = {
  value: number
  decimals: number
  suffix?: string
  className?: string
  /** Roll up from 0 when the number first appears. */
  rollIn?: boolean
}

/**
 * Shows a number as digit wheels. When the value changes, each wheel glides
 * to its new digit with a long, soft ease (see .odometer__strip in App.css).
 */
export function Odometer({ value, decimals, suffix, className, rollIn = false }: Props) {
  const [shown, setShown] = useState(rollIn ? 0 : value)

  // Wait one frame so the wheels are on screen at 0 before they roll.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(value))
    return () => cancelAnimationFrame(frame)
  }, [value])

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
                  transform: `translateY(${(-wheel.digit / DIGITS.length) * 100}%)`,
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
