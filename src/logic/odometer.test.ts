import { describe, expect, it } from 'vitest'
import { odometerWheels } from './odometer'

const digits = (value: number, decimals: number) => odometerWheels(value, decimals).map((w) => w.digit)
const places = (value: number, decimals: number) => odometerWheels(value, decimals).map((w) => w.place)

describe('odometerWheels', () => {
  it('splits a value into its shown digits', () => {
    expect(digits(22.9, 1)).toEqual([2, 2, 9])
    expect(digits(0, 1)).toEqual([0, 0])
    expect(digits(193.4, 1)).toEqual([1, 9, 3, 4])
    expect(digits(40, 0)).toEqual([4, 0])
  })

  it('rounds to the shown decimals', () => {
    expect(digits(22.96, 1)).toEqual([2, 3, 0])
  })

  it('keys wheels by place, so a wheel keeps its identity as the number grows', () => {
    expect(places(9.5, 1)).toEqual([1, 0])
    expect(places(10.5, 1)).toEqual([2, 1, 0])
  })

  it('treats bad input as zero', () => {
    expect(digits(NaN, 1)).toEqual([0, 0])
    expect(digits(-3, 1)).toEqual([0, 0])
  })
})
