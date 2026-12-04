/** One digit wheel: which place it sits in, and the digit it should show. */
export type Wheel = {
  place: number // 0 is the lowest shown place (tenths for 22.9), counting up
  digit: number
}

/**
 * Splits a number into digit wheels, highest place first. Each wheel then
 * glides to its own digit, so a new value settles gently instead of the low
 * digits spinning through every number in between.
 */
export function odometerWheels(value: number, decimals: number): Wheel[] {
  const safe = Number.isFinite(value) && value > 0 ? value : 0
  const digits = safe.toFixed(decimals).replace('.', '')
  return digits
    .split('')
    .map((d, i) => ({ place: digits.length - 1 - i, digit: Number(d) }))
}
