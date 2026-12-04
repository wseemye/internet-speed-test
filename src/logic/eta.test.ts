import { describe, expect, it } from 'vitest'
import { estimateRemainingMs, formatRemaining } from './eta'

const steps = [
  { bytes: 1e5, count: 1, bypassMinDuration: true },
  { bytes: 1e6, count: 2 },
  { bytes: 1e7, count: 2 },
]

describe('estimateRemainingMs', () => {
  it('needs a speed', () => {
    expect(estimateRemainingMs(steps, [], null, 10)).toBeNull()
  })

  it('adds up the requests still to run', () => {
    // 100 Mbps: 1 MB takes 80 ms, 10 MB takes 800 ms. The finished 100 kB
    // request took 20 ms for 8 ms of transfer, so each request adds 12 ms.
    const done = [{ bytes: 1e5, duration: 20 }]
    expect(estimateRemainingMs(steps, done, 1e8, 10)).toBeCloseTo(2 * 92 + 2 * 812)
  })

  it('uses one round trip before any request is done', () => {
    expect(estimateRemainingMs(steps.slice(1), [], 1e8, 10)).toBeCloseTo(2 * 90 + 2 * 810)
  })

  it('stops after a step that is too slow, as the engine does', () => {
    // 10 Mbps: 1 MB takes 800 ms, 10 MB takes 8 s, so the 10 MB step is the last.
    const many = [...steps, { bytes: 1e8, count: 3 }]
    expect(estimateRemainingMs(many, [], 1e7, 0)).toBeCloseTo(80 + 2 * 800 + 2 * 8000)
  })

  it('ends when a finished step was slow', () => {
    const done = [
      { bytes: 1e5, duration: 20 },
      { bytes: 1e6, duration: 1500 },
      { bytes: 1e6, duration: 1400 },
    ]
    expect(estimateRemainingMs(steps, done, 1e8, 10)).toBe(0)
  })
})

describe('formatRemaining', () => {
  it('reads naturally', () => {
    expect(formatRemaining(800)).toBe('Almost done')
    expect(formatRemaining(11200)).toBe('About 12 sec left')
    expect(formatRemaining(130000)).toBe('About 2 min left')
  })
})
