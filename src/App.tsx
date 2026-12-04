import { FaceFeatures } from './components/FaceFeatures'
import { Odometer } from './components/Odometer'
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

/** A number that rolls up from 0 on the odometer when it first appears. */
function RollingNumber({ value, decimals, suffix, className }: {
  value: number
  decimals: number
  suffix?: string
  className?: string
}) {
  const shown = useEasedValue(value, 0)
  return <Odometer value={shown} decimals={decimals} suffix={suffix} className={className} />
}

function StatCard({ label, ms, missing }: { label: string; ms: number | null; missing?: string }) {
  return (
    <div className="stat">
      <span className="stat__label">{label}</span>
      {ms != null ? (
        <RollingNumber value={Math.round(ms)} decimals={0} suffix=" ms" className="stat__value" />
      ) : missing ? (
        <span className="stat__value">{missing}</span>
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

function App() {
  const test = useSpeedTest()
  const { status, result, errorKind } = test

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
              value={status === 'running' ? shownMbps : 0}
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
              <RollingNumber value={result.downloadMbps} decimals={1} className="result__number" />
              <span className="result__unit">Mbps download</span>
            </div>
            <div className="stats">
              <StatCard label="Latency" ms={result.latencyMs} missing="–" />
              <StatCard label="Jitter" ms={result.jitterMs} missing="–" />
            </div>
            <div className="verdict">
              <p className="verdict__title">{verdict.title}</p>
              <p className="verdict__detail">{verdict.detail}</p>
            </div>
            <button type="button" className="button button--primary" onClick={test.start}>
              Test again
            </button>
          </div>
        )}

        {status === 'idle' && (
          <button type="button" className="button button--primary" onClick={test.start}>
            Start
          </button>
        )}

        {status === 'error' && (
          <button type="button" className="button button--primary" onClick={test.start}>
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
