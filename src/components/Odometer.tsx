import { Fragment } from 'react'
import { odometerWheels } from '../logic/odometer'

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0']
const LEADING = ['', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0']

type Props = {
  value: number
  decimals: number
  suffix?: string
  className?: string
}

/**
 * Shows a number as rolling digit wheels. Feed it an eased value and the
 * digits roll smoothly, carrying like a car's odometer.
 */
export function Odometer({ value, decimals, suffix, className }: Props) {
  const wheels = odometerWheels(value, decimals)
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
                style={{ transform: `translateY(${(-wheel.position / DIGITS.length) * 100}%)` }}
              >
                {(wheel.leading ? LEADING : DIGITS).map((digit, i) => (
                  <span key={i} className="odometer__digit">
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
