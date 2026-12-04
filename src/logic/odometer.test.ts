import { describe, expect, it } from 'vitest'
import { odometerWheels } from './odometer'

const positions = (value: number, decimals: number) =>
  odometerWheels(value, decimals).map((w) => Math.round(w.position * 100) / 100)

describe('odometerWheels', () => {
  it('shows the plain digits for a settled value', () => {
    expect(positions(22.9, 1)).toEqual([2, 2, 9])
    expect(positions(0, 1)).toEqual([0, 0])
    expect(positions(193.4, 1)).toEqual([1, 9, 3, 4])
    expect(positions(40, 0)).toEqual([4, 0])
  })

  it('turns the lowest wheel continuously', () => {
    expect(positions(22.84, 1)).toEqual([2, 2, 8.4])
  })

  it('carries into the next wheel only while the lower one passes 9', () => {
    // Units stays put until tenths passes 9.
    expect(positions(22.85, 1)).toEqual([2, 2, 8.5])
    // 22.95: tenths is at 9.5, so units is halfway from 2 to 3.
    expect(positions(22.95, 1)).toEqual([2, 2.5, 9.5])
    expect(positions(29.95, 1)).toEqual([2.5, 9.5, 9.5])
  })

  it('rolls in a new leading wheel from blank', () => {
    const wheels = odometerWheels(9.95, 1)
    expect(wheels[0]).toMatchObject({ leading: true })
    expect(wheels[0].position).toBeCloseTo(0.5)
    expect(odometerWheels(9.5, 1).some((w) => w.leading)).toBe(false)
  })

  it('treats bad input as zero', () => {
    expect(positions(NaN, 1)).toEqual([0, 0])
    expect(positions(-3, 1)).toEqual([0, 0])
  })
})
