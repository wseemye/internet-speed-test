import { describe, expect, it } from 'vitest'
import { JITTER_BAD_MS, pickFace } from './pickFace'

describe('pickFace', () => {
  it.each([
    [0, 5, 'sad'],
    [4.9, 5, 'sad'],
    [5, 5, 'flat'],
    [19.9, 5, 'flat'],
    [20, 5, 'smile'],
    [99.9, 5, 'smile'],
    [100, 5, 'sunglasses'],
    [900, 5, 'sunglasses'],
    [300, 45, 'woozy'],
    [2, 45, 'woozy'],
  ] as const)('%s Mbps with %s ms jitter is %s', (downloadMbps, jitterMs, face) => {
    expect(pickFace({ downloadMbps, jitterMs })).toBe(face)
  })

  it('falls back to speed alone when jitter is missing', () => {
    expect(pickFace({ downloadMbps: 150 })).toBe('sunglasses')
    expect(pickFace({ downloadMbps: 150, jitterMs: null })).toBe('sunglasses')
  })

  it('jitter exactly at the threshold is not woozy', () => {
    expect(pickFace({ downloadMbps: 50, jitterMs: JITTER_BAD_MS })).toBe('smile')
  })

  it('returns null for an unusable speed', () => {
    expect(pickFace({ downloadMbps: NaN })).toBeNull()
    expect(pickFace({ downloadMbps: -1 })).toBeNull()
  })
})
