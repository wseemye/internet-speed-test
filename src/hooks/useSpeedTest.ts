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

/** How long the test may go quiet before checking the connection is still there. */
export const QUIET_MS = 6000
/** Generous: a busy line answers slowly, and slow is not dead. */
const PROBE_TIMEOUT_MS = 6000
/** Checks that must fail in a row before the test gives up, so one slow answer never ends it. */
export const PROBE_STRIKES = 2

/**
 * A tiny request, to tell a slow download from a dead connection. Phones
 * that lose signal often still report being online, and the engine's
 * requests then just hang. It asks the test server itself, which must be
 * reachable for the test to work at all, so a browser extension blocking some
 * other host can never end a test. no-cors: only whether an answer arrives
 * matters, not what it says.
 */
export type Probe = () => Promise<void>

const probeServer: Probe = async () => {
  await fetch(`https://speed.cloudflare.com/cdn-cgi/trace?t=${Date.now()}`, {
    mode: 'no-cors',
    cache: 'no-store',
    signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
  })
}

function orNull(value: number | null | undefined): number | null {
  return value == null || !Number.isFinite(value) ? null : value
}

export function useSpeedTest(makeEngine: () => Engine = createEngine, probe: Probe = probeServer) {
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
  // When the engine last reported anything, to notice a connection that died silently.
  const lastHeardRef = useRef(0)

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
      lastHeardRef.current = performance.now()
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
      lastHeardRef.current = performance.now()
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
    lastHeardRef.current = performance.now()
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

  // A connection can die without the device noticing: no offline event, the
  // requests just hang. While the test is quiet, check the internet is still
  // reachable, and crumble the gauge once it clearly is not (several checks
  // in a row with no answer). Any answer, or any progress, clears the count.
  useEffect(() => {
    if (status !== 'running') return
    let checking = false
    let strikes = 0
    let heardAt = lastHeardRef.current
    const id = setInterval(() => {
      if (lastHeardRef.current !== heardAt) {
        heardAt = lastHeardRef.current
        strikes = 0
      }
      if (checking || performance.now() - lastHeardRef.current < QUIET_MS) return
      checking = true
      probe()
        .then(() => {
          strikes = 0
        })
        .catch(() => {
          strikes += 1
          if (strikes >= PROBE_STRIKES) fail('offline')
        })
        .finally(() => {
          checking = false
        })
    }, 500)
    return () => clearInterval(id)
  }, [status, probe, fail])

  // On unmount, stop the engine so nothing updates a component that is gone.
  useEffect(() => {
    return () => {
      activeRef.current = false
      engineRef.current?.pause()
    }
  }, [])

  return { status, liveMbps, latencyMs, jitterMs, remaining, result, errorKind, start, cancel, reset }
}
