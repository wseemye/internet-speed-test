import { useCallback, useEffect, useRef, useState } from 'react'
import SpeedTest from '@cloudflare/speedtest'
import type { MeasurementConfig, Results } from '@cloudflare/speedtest'
import { estimateRemainingMs, type DownloadStep } from '../logic/eta'
import { bpsToMbps } from '../logic/gauge'

export type Status = 'idle' | 'running' | 'done' | 'error'

export type FinalResult = {
  downloadMbps: number
  latencyMs: number | null
  jitterMs: number | null
}

export type ErrorKind = 'offline' | 'failed' | 'cancelled'

/** The subset of the engine this hook uses, so tests can pass a fake. */
export type Engine = {
  results: Results
  play(): void
  pause(): void
  restart(): void
  onResultsChange: (payload: { type: string }) => void
  onFinish: (results: Results) => void
  onError: (message: string) => void
}

/**
 * The engine's default sequence without the upload steps.
 * Upload and packet loss are out of scope for v0.1.
 */
export const MEASUREMENTS: MeasurementConfig[] = [
  { type: 'latency', numPackets: 2 },
  { type: 'download', bytes: 1e5, count: 1, bypassMinDuration: true },
  { type: 'latency', numPackets: 20 },
  { type: 'download', bytes: 1e5, count: 9 },
  { type: 'download', bytes: 1e6, count: 8 },
  { type: 'download', bytes: 1e7, count: 6 },
  { type: 'download', bytes: 25e6, count: 4 },
  { type: 'download', bytes: 1e8, count: 3 },
  { type: 'download', bytes: 25e7, count: 2 },
]

const DOWNLOAD_STEPS = MEASUREMENTS.filter((m) => m.type === 'download') as DownloadStep[]

/** Time left, and when it was worked out, so the screen can count down between updates. */
export type Remaining = { ms: number; at: number }

function createEngine(): Engine {
  // autoStart off so nothing runs until Start. logAimApiUrl null so results
  // are not posted back to Cloudflare.
  return new SpeedTest({
    autoStart: false,
    measurements: MEASUREMENTS,
    logAimApiUrl: null,
  }) as unknown as Engine
}

function orNull(value: number | null | undefined): number | null {
  return value == null || !Number.isFinite(value) ? null : value
}

export function useSpeedTest(makeEngine: () => Engine = createEngine) {
  const [status, setStatus] = useState<Status>('idle')
  const [liveMbps, setLiveMbps] = useState<number | null>(null)
  const [latencyMs, setLatencyMs] = useState<number | null>(null)
  const [jitterMs, setJitterMs] = useState<number | null>(null)
  const [remaining, setRemaining] = useState<Remaining | null>(null)
  const [result, setResult] = useState<FinalResult | null>(null)
  const [errorKind, setErrorKind] = useState<ErrorKind | null>(null)

  // The engine lives in a ref: created once, never restarted by a re-render.
  const engineRef = useRef<Engine | null>(null)
  // Whether the engine has run before, so the next start uses restart().
  const hasRunRef = useRef(false)
  // Events from a cancelled run are ignored.
  const activeRef = useRef(false)

  const fail = useCallback((kind: ErrorKind) => {
    if (!activeRef.current) return
    activeRef.current = false
    engineRef.current?.pause()
    setErrorKind(kind)
    setStatus('error')
  }, [])

  const getEngine = useCallback((): Engine => {
    if (engineRef.current) return engineRef.current
    const engine = makeEngine()
    engine.onResultsChange = ({ type }) => {
      if (!activeRef.current) return
      const results = engine.results
      if (type === 'latency') {
        setLatencyMs(orNull(results.getUnloadedLatency()))
        setJitterMs(orNull(results.getUnloadedJitter()))
      }
      if (type === 'download') {
        const bps = results.getDownloadBandwidth()
        if (bps != null) setLiveMbps(bpsToMbps(bps))
        const ms = estimateRemainingMs(
          DOWNLOAD_STEPS,
          results.getDownloadBandwidthPoints(),
          bps ?? null,
          orNull(results.getUnloadedLatency()),
        )
        if (ms != null) setRemaining({ ms, at: performance.now() })
      }
    }
    engine.onFinish = (results) => {
      if (!activeRef.current) return
      activeRef.current = false
      const bps = results.getDownloadBandwidth()
      if (bps == null) {
        setErrorKind('failed')
        setStatus('error')
        return
      }
      setResult({
        downloadMbps: bpsToMbps(bps),
        latencyMs: orNull(results.getUnloadedLatency()),
        jitterMs: orNull(results.getUnloadedJitter()),
      })
      setStatus('done')
    }
    // The engine skips a failed request and carries on, so one network hiccup
    // is not a failed test. The test only fails if it ends with no download
    // result (handled in onFinish) or the device goes offline.
    engine.onError = () => {
      if (!navigator.onLine) fail('offline')
    }
    engineRef.current = engine
    return engine
  }, [makeEngine, fail])

  const start = useCallback(() => {
    setLiveMbps(null)
    setLatencyMs(null)
    setJitterMs(null)
    setRemaining(null)
    setResult(null)
    setErrorKind(null)
    if (!navigator.onLine) {
      setErrorKind('offline')
      setStatus('error')
      return
    }
    const engine = getEngine()
    activeRef.current = true
    setStatus('running')
    // play() does nothing once a run has finished, so later runs restart.
    if (hasRunRef.current) engine.restart()
    else engine.play()
    hasRunRef.current = true
  }, [getEngine])

  // Cancelling ends the run like an error, so the gauge crumbles and offers a restart.
  const cancel = useCallback(() => {
    activeRef.current = false
    engineRef.current?.pause()
    setLiveMbps(null)
    setRemaining(null)
    setErrorKind('cancelled')
    setStatus('error')
  }, [])

  const reset = useCallback(() => {
    setResult(null)
    setErrorKind(null)
    setLiveMbps(null)
    setLatencyMs(null)
    setJitterMs(null)
    setRemaining(null)
    setStatus('idle')
  }, [])

  // Losing the network mid-test goes straight to the error state.
  useEffect(() => {
    const onOffline = () => fail('offline')
    window.addEventListener('offline', onOffline)
    return () => window.removeEventListener('offline', onOffline)
  }, [fail])

  // On unmount, stop the engine so nothing updates a component that is gone.
  useEffect(() => {
    return () => {
      activeRef.current = false
      engineRef.current?.pause()
    }
  }, [])

  return { status, liveMbps, latencyMs, jitterMs, remaining, result, errorKind, start, cancel, reset }
}
