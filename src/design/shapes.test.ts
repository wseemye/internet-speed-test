import { describe, expect, it } from 'vitest'
import { facePaths } from './faces'
import { TILE_COLORS_DARK, TILE_COLORS_LIGHT, TILE_COUNT, gaugeShape, pileShape, ringShape } from './tiles'

describe('tile shapes', () => {
  it.each([
    ['gauge', gaugeShape],
    ['ring', ringShape],
    ['pile', pileShape],
  ])('%s has exactly TILE_COUNT tiles', (_, shape) => {
    expect(shape).toHaveLength(TILE_COUNT)
  })

  it('has one colour per tile in both modes', () => {
    expect(TILE_COLORS_DARK).toHaveLength(TILE_COUNT)
    expect(TILE_COLORS_LIGHT).toHaveLength(TILE_COUNT)
  })

  it('spans 270 degrees on the gauge and a full circle on the ring', () => {
    expect(gaugeShape[TILE_COUNT - 1].angle - gaugeShape[0].angle).toBeCloseTo(270)
    expect(ringShape[1].angle - ringShape[0].angle).toBeCloseTo(360 / TILE_COUNT)
  })
})

describe('faces', () => {
  it('has features for all five faces', () => {
    for (const face of ['sad', 'flat', 'smile', 'sunglasses', 'woozy'] as const) {
      expect(facePaths[face].length).toBeGreaterThan(0)
    }
  })
})
