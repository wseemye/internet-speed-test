import { act, renderHook } from '@testing-library/react'
import type { Results } from '@cloudflare/speedtest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PROBE_STRIKES, QUIET_MS, useSpeedTest, type Engine } from './useSpeedTest'

function fakeResults(values: { bps?: number; latency?: number; jitter?: number | null }): Results {
  return {
    getDownloadBandwidth: () => values.bps,
    getDownloadBandwidthPoints: () => [],
    getUnloadedLatency: () => values.latency,
    getUnloadedJitter: () => values.jitter,
  } as unknown as Results
}

function makeFake() {
  const engine = {
    results: fakeResults({}),
    play: vi.fn(),
    pause: vi.fn(),
    restart: vi.fn(),
    // Replaced by the hook with its own handlers.
    onResultsChange: (() => {}) as Engine['onResultsChange'],
    onFinish: (() => {}) as Engine['onFinish'],
    onError: (() => {}) as Engine['onError'],
  } satisfies Engine
  return engine
}

function setOnline(online: boolean) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online)
}

afterEach(() => vi.restoreAllMocks())

describe('useSpeedTest', () => {
  it('goes idle -> running -> done', () => {
    setOnline(true)
    const engine = makeFake()
    const { result } = renderHook(() => useSpeedTest(() => engine))
    expect(result.current.status).toBe('idle')

    act(() => result.current.start())
    expect(result.current.status).toBe('running')
    expect(engine.play).toHaveBeenCalledOnce()

    engine.results = fakeResults({ bps: 42_000_000, latency: 12, jitter: 3 })
    act(() => engine.onResultsChange({ type: 'download' }))
    expect(result.current.liveMbps).toBeCloseTo(42)

    act(() => engine.onFinish(fakeResults({ bps: 193_400_000, latency: 5, jitter: 2 })))
    expect(result.current.status).toBe('done')
    expect(result.current.result).toEqual({ downloadMbps: 193.4, latencyMs: 5, jitterMs: 2 })
  })

  it('keeps running through a single failed request', () => {
    setOnline(true)
    const engine = makeFake()
    const { result } = renderHook(() => useSpeedTest(() => engine))
    act(() => result.current.start())
    act(() => engine.onError('Connection failed'))
    expect(result.current.status).toBe('running')
  })

  it('goes idle -> running -> error when the test ends with no download result', () => {
    setOnline(true)
    const engine = makeFake()
    const { result } = renderHook(() => useSpeedTest(() => engine))
    act(() => result.current.start())
    act(() => engine.onFinish(fakeResults({})))
    expect(result.current.status).toBe('error')
    expect(result.current.errorKind).toBe('failed')
  })

  it('goes to the offline error when an error arrives while offline', () => {
    setOnline(true)
    const engine = makeFake()
    const { result } = renderHook(() => useSpeedTest(() => engine))
    act(() => result.current.start())
    setOnline(false)
    act(() => engine.onError('Connection failed'))
    expect(result.current.status).toBe('error')
    expect(result.current.errorKind).toBe('offline')
    expect(engine.pause).toHaveBeenCalled()
  })

  it('shows the offline error straight away when there is no network', () => {
    setOnline(false)
    const engine = makeFake()
    const { result } = renderHook(() => useSpeedTest(() => engine))
    act(() => result.current.start())
    expect(result.current.status).toBe('error')
    expect(result.current.errorKind).toBe('offline')
    expect(engine.play).not.toHaveBeenCalled()
  })

  it('cancel ends the run as cancelled and ignores late events', () => {
    setOnline(true)
    const engine = makeFake()
    const { result } = renderHook(() => useSpeedTest(() => engine))
    act(() => result.current.start())
    act(() => result.current.cancel())
    expect(result.current.status).toBe('error')
    expect(result.current.errorKind).toBe('cancelled')
    expect(engine.pause).toHaveBeenCalled()

    act(() => engine.onFinish(fakeResults({ bps: 50_000_000 })))
    expect(result.current.status).toBe('error')
    expect(result.current.result).toBeNull()
  })

  it('restarts the engine for a second run', () => {
    setOnline(true)
    const engine = makeFake()
    const { result } = renderHook(() => useSpeedTest(() => engine))
    act(() => result.current.start())
    act(() => engine.onFinish(fakeResults({ bps: 10_000_000 })))
    act(() => result.current.start())
    expect(result.current.status).toBe('running')
    expect(engine.restart).toHaveBeenCalledOnce()
  })

  it('crumbles to offline when the connection dies silently mid-test', async () => {
    vi.useFakeTimers()
    setOnline(true)
    const engine = makeFake()
    const probe = vi.fn(() => Promise.reject(new Error('no network')))
    const { result } = renderHook(() => useSpeedTest(() => engine, probe))
    act(() => result.current.start())
    await act(async () => {
      vi.advanceTimersByTime(QUIET_MS + 600)
    })
    // One failed check is not enough.
    expect(result.current.status).toBe('running')
    for (let i = 1; i < PROBE_STRIKES; i++) {
      await act(async () => {
        vi.advanceTimersByTime(600)
      })
    }
    expect(probe).toHaveBeenCalledTimes(PROBE_STRIKES)
    expect(result.current.status).toBe('error')
    expect(result.current.errorKind).toBe('offline')
    expect(engine.pause).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('keeps running through a slow but live download', async () => {
    vi.useFakeTimers()
    setOnline(true)
    const engine = makeFake()
    const probe = vi.fn(() => Promise.resolve())
    const { result } = renderHook(() => useSpeedTest(() => engine, probe))
    act(() => result.current.start())
    await act(async () => {
      vi.advanceTimersByTime(QUIET_MS * 3)
    })
    expect(probe).toHaveBeenCalled()
    expect(result.current.status).toBe('running')
    vi.useRealTimers()
  })
})
