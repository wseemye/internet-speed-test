import { unlockAudio } from './audio/brick'
import { FaceFeatures } from './components/FaceFeatures'
import { Odometer } from './components/Odometer'
import { ThemeToggle } from './components/ThemeToggle'
import { Tiles, type TileShape } from './components/Tiles'
import { TICK_LABELS, TILE_COUNT } from './design/tiles'
import { useEasedValue } from './hooks/useEasedValue'
import { useSpeedTest, type ErrorKind } from './hooks/useSpeedTest'
import { formatMbps, litTileCount, speedToGaugePosition } from './logic/gauge'
import { VERDICTS, pickFace } from './logic/pickFace'

const ERRORS: Record<ErrorKind, { title: string; detail: string }> = {
  offline: { title: 'No connection', detail: 'Check your network and try again' },
  failed: { title: 'The test failed', detail: 'Something went wrong. Try again' },
}

function formatMs(ms: number | null): string | null {
  return ms == null ? null : `${Math.round(ms)} ms`
}

function StatCard({ label, ms }: { label: string; ms: number | null }) {
  return (
    <div className="stat">
      <span className="stat__label">{label}</span>
      {ms != null ? (
        <Odometer value={Math.round(ms)} decimals={0} suffix=" ms" className="stat__value" rollIn />
      ) : (
        <span className="stat__pending" aria-label="Measuring">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className="stat__dot" />
          ))}
        </span>
      )}
    </div>
  )
}

function InlineStat({ label, ms }: { label: string; ms: number | null }) {
  return (
    <span className="inline-stat">
      <span className="inline-stat__label">{label}</span>
      {ms != null ? (
        <Odometer value={Math.round(ms)} decimals={0} suffix=" ms" className="inline-stat__value" rollIn />
      ) : (
        <span className="inline-stat__value">–</span>
      )}
    </span>
  )
}

function App() {
  const test = useSpeedTest()
  const { status, result, errorKind } = test

  // Every way into a test goes through a click, which is when sound can be unlocked.
  const start = () => {
    unlockAudio()
    test.start()
  }

  const liveTarget = status === 'running' ? (test.liveMbps ?? 0) : 0
  const shownMbps = useEasedValue(liveTarget)
  const position = speedToGaugePosition(shownMbps)
  const lit = status === 'running' ? litTileCount(position, TILE_COUNT) : 0
  const overflow = status === 'running' && shownMbps >= 100

  const face = result ? pickFace({ downloadMbps: result.downloadMbps, jitterMs: result.jitterMs }) : null
  const verdict = face ? VERDICTS[face] : null

  const shape: TileShape = status === 'done' ? 'ring' : status === 'error' ? 'pile' : 'gauge'

  let gaugeLabel = 'Speed gauge, ready to test'
  if (status === 'running') gaugeLabel = `Testing download: ${formatMbps(shownMbps)} Mbps`
  if (status === 'done' && result && verdict) {
    const latency = formatMs(result.latencyMs)
    gaugeLabel = `${verdict.label}: ${Math.round(result.downloadMbps)} Mbps download${latency ? `, ${latency} latency` : ''}.`
  }
  if (status === 'error' && errorKind) gaugeLabel = ERRORS[errorKind].title

  const statusText =
    status === 'running' ? (test.liveMbps == null ? 'Testing latency…' : 'Testing download…') : 'Ready'

  return (
    <main className="page">
      <section className={`popup popup--${status}`}>
        <header className="popup__header">
          <h1 className="popup__title">Speed test</h1>
          <ThemeToggle />
        </header>

        <div className="gauge" role="img" aria-label={gaugeLabel}>
          <Tiles shape={shape} lit={lit} overflow={overflow} />

          <div className="gauge__ticks" aria-hidden="true">
            {TICK_LABELS.map((tick) => (
              <span
                key={tick.label}
                className="gauge__tick"
                style={{ left: `${(tick.left / 344) * 100}%`, top: `${(tick.top / 290) * 100}%` }}
              >
                {tick.label}
              </span>
            ))}
          </div>

          <div className="gauge__readout" aria-hidden="true">
            <Odometer
              value={liveTarget}
              decimals={1}
              className={`gauge__number ${status === 'idle' ? 'gauge__number--idle' : ''}`}
            />
            <span className="gauge__unit">Mbps</span>
          </div>
          <p className="gauge__status" aria-hidden="true">
            {statusText}
          </p>

          {face && <FaceFeatures key={face} face={face} />}

          {status === 'error' && errorKind && (
            <div className="gauge__error">
              <p className="gauge__error-title">{ERRORS[errorKind].title}</p>
              <p className="gauge__error-detail">{ERRORS[errorKind].detail}</p>
            </div>
          )}
        </div>

        {status === 'running' && (
          <div className="panel">
            <div className="stats">
              <StatCard label="Latency" ms={test.latencyMs} />
              <StatCard label="Jitter" ms={test.jitterMs} />
            </div>
            <button type="button" className="button button--secondary" onClick={test.cancel}>
              Cancel
            </button>
          </div>
        )}

        {status === 'done' && result && verdict && (
          <div className="panel panel--result">
            <div className="result__download">
              <Odometer value={result.downloadMbps} decimals={1} className="result__number" rollIn />
              <span className="result__unit">Mbps download</span>
            </div>
            <div className="inline-stats">
              <InlineStat label="Latency" ms={result.latencyMs} />
              <InlineStat label="Jitter" ms={result.jitterMs} />
            </div>
            <div className="verdict">
              <p className="verdict__title">{verdict.title}</p>
              <p className="verdict__detail">{verdict.detail}</p>
            </div>
            <button type="button" className="button button--primary" onClick={start}>
              Test again
            </button>
          </div>
        )}

        {status === 'idle' && (
          <button type="button" className="button button--primary" onClick={start}>
            Start
          </button>
        )}

        {status === 'error' && (
          <button type="button" className="button button--primary" onClick={start}>
            Try again
          </button>
        )}

        <p className="visually-hidden" aria-live="polite">
          {status === 'done' && verdict ? `${gaugeLabel} ${verdict.title}` : ''}
          {status === 'error' && errorKind ? `${ERRORS[errorKind].title}. ${ERRORS[errorKind].detail}.` : ''}
        </p>
      </section>
    </main>
  )
}

export default App
