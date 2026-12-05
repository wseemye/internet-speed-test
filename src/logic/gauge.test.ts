import { describe, expect, it } from 'vitest'
import { BURST_MS, bpsToMbps, nextDamage, formatMbps, litTileCount, overloadLevel, speedToGaugePosition } from './gauge'

describe('speedToGaugePosition', () => {
  it.each([
    [0, 0],
    [1, 1 / 6],
    [5, 2 / 6],
    [10, 3 / 6],
    [20, 4 / 6],
    [50, 5 / 6],
    [100, 1],
    [150, 1],
  ])('%s Mbps maps to %s', (mbps, position) => {
    expect(speedToGaugePosition(mbps)).toBeCloseTo(position)
  })

  it('maps a value halfway through a segment to the halfway point', () => {
    expect(speedToGaugePosition(3)).toBeCloseTo(1.5 / 6)
  })

  it('maps NaN and negative speeds to 0', () => {
    expect(speedToGaugePosition(NaN)).toBe(0)
    expect(speedToGaugePosition(-5)).toBe(0)
  })

  it('never decreases as speed increases', () => {
    let previous = 0
    for (let mbps = 0; mbps <= 200; mbps += 0.25) {
      const position = speedToGaugePosition(mbps)
      expect(position).toBeGreaterThanOrEqual(previous)
      previous = position
    }
  })
})

describe('litTileCount', () => {
  it('lights nothing at zero and everything at the end', () => {
    expect(litTileCount(0, 37)).toBe(0)
    expect(litTileCount(1, 37)).toBe(37)
  })

  it('moves visibly for a very slow connection', () => {
    expect(litTileCount(speedToGaugePosition(0.1), 37)).toBe(1)
  })

  it('matches the Paper testing frame: 20.4 Mbps lights 25 tiles', () => {
    expect(litTileCount(speedToGaugePosition(20.4), 37)).toBe(25)
  })
})

describe('units and formatting', () => {
  it('converts bits per second to Mbps', () => {
    expect(bpsToMbps(193_400_000)).toBeCloseTo(193.4)
  })

  it('shows one decimal place', () => {
    expect(formatMbps(193.44)).toBe('193.4')
    expect(formatMbps(0)).toBe('0.0')
  })
})

describe('overload', () => {
  it('is zero up to 120 Mbps and full at 1000', () => {
    expect(overloadLevel(50)).toBe(0)
    expect(overloadLevel(100)).toBe(0)
    expect(overloadLevel(120)).toBe(0)
    expect(overloadLevel(121)).toBeGreaterThan(0)
    expect(overloadLevel(1000)).toBe(1)
    expect(overloadLevel(5000)).toBe(1)
    expect(overloadLevel(Number.NaN)).toBe(0)
  })

  it('grows on a log scale', () => {
    expect(overloadLevel(Math.sqrt(120 * 1000))).toBeCloseTo(0.5)
  })

  it('builds damage slowly, faster further past the limit, up to 1', () => {
    expect(nextDamage(0, 0, 1000)).toBe(0)
    expect(nextDamage(0.3, 0, 1000)).toBe(0.3)
    expect(nextDamage(0, 1, BURST_MS)).toBe(1)
    expect(nextDamage(0, 0.2, 1000)).toBeLessThan(nextDamage(0, 0.8, 1000))
    expect(nextDamage(0.9, 1, 10_000)).toBe(1)
  })
})
