/** One rolling digit wheel. `position` runs from 0 to 10; 9.5 is halfway from 9 to 0. */
export type Wheel = {
  place: number // 0 is the lowest shown place (tenths for 22.9), counting up
  position: number
  /** A wheel that only exists while rolling in shows a blank instead of 0. */
  leading: boolean
}

/**
 * Turns a number into odometer wheels. Like a real odometer, the lowest
 * wheel turns continuously and each higher wheel only moves while the wheel
 * below it passes from 9 to 0.
 */
export function odometerWheels(value: number, decimals: number): Wheel[] {
  const safe = Number.isFinite(value) && value > 0 ? value : 0
  // Round away float noise (22.9 * 10 = 229.00000000000003).
  const scaled = Math.round(safe * 10 ** decimals * 1e6) / 1e6
  const integerDigits = Math.max(1, Math.floor(safe).toString().length)
  const count = integerDigits + decimals

  const wheels: Wheel[] = []
  let below = scaled % 10
  wheels.push({ place: 0, position: below, leading: false })
  for (let place = 1; place <= count; place++) {
    const base = Math.floor(scaled / 10 ** place) % 10
    const carry = below > 9 ? below - 9 : 0
    const position = base + carry
    if (place === count) {
      // One extra wheel above the top digit, shown only while it rolls in (9.9 to 10).
      if (position > 0) wheels.push({ place, position, leading: true })
      break
    }
    wheels.push({ place, position, leading: false })
    below = position
  }
  return wheels.reverse()
}
