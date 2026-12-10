import { useState, type ReactNode } from 'react'
import { unlockAudio } from './audio/brick'
import { Cracks } from './components/Cracks'
import { FaceFeatures } from './components/FaceFeatures'
import { Odometer } from './components/Odometer'
import { ThemeToggle } from './components/ThemeToggle'
import { Tiles, type TileShape } from './components/Tiles'
import { CAPTION_DATA } from './content/captions'
import { BOX_HEIGHT, BOX_WIDTH, TICK_LABELS, TILE_COUNT } from './design/tiles'
import { useCardHeight } from './hooks/useCardHeight'
import { useCountdown } from './hooks/useCountdown'
import { useEasedValue } from './hooks/useEasedValue'
import { useServer } from './hooks/useServer'
import { useSpeedTest, type ErrorKind } from './hooks/useSpeedTest'
import { useVisitorPlace } from './hooks/useVisitorPlace'
import { formatRemaining } from './logic/eta'
import { TICKS, formatMbps, litTileCount, overloadLevel, speedToGaugePosition } from './logic/gauge'
import { VERDICTS, pickFace } from './logic/pickFace'
import { pickCaption } from './logic/place'

const ERRORS: Record<ErrorKind, { title: string; detail: string }> = {
  offline: { title: 'No connection', detail: 'Check your network and try again' },
  failed: { title: 'The test failed', detail: 'Something went wrong. Try again' },
  cancelled: { title: 'Test cancelled', detail: 'Restart whenever you’re ready' },
}

function formatMs(ms: number | null): string | null {
  return ms == null ? null : `${Math.round(ms)} ms`
}

const LEARN_MORE_URL = 'https://github.com/cloudflare/speedtest'
const SITE_URL = 'https://wseem.com'
const FEEDBACK_URL = 'https://github.com/wseemye/internet-speed-test/issues'

/** A small card: label on top, value below. While a value is missing it shows pulsing dots. */
function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="stat">
      <span className="stat__label">{label}</span>
      {children ?? (
        <span className="stat__pending" aria-label="Measuring">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className="stat__dot" />
          ))}
        </span>
      )}
    </div>
  )
}

function Ms({ ms, missing, inline }: { ms: number | null; missing?: string; inline?: boolean }) {
  if (ms != null) {
    return <Odometer value={Math.round(ms)} decimals={0} suffix=" ms" className={inline ? undefined : 'stat__value'} rollIn />
  }
  if (!missing) return null
  return inline ? <>{missing}</> : <span className="stat__value">{missing}</span>
}

/** A label followed by its value in a small box, read inline: Latency [4 ms]. */
function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="fact">
      <span className="fact__label">{label}</span>
      <span className="fact__value">{children}</span>
    </span>
  )
}

// Where each tick label sits along the gauge, so passed labels can light up.
const TICKS_AT: Record<string, number> = Object.fromEntries(
  TICK_LABELS.map((tick, i) => [tick.label, speedToGaugePosition(TICKS[i])]),
)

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

  // Past 120 the card starts to break. Damage only grows during a run (a
  // crack does not heal when the speed dips) and clears when the run ends.
  const [damage, setDamage] = useState(0)
  const level = status === 'running' ? overloadLevel(shownMbps) : 0
  if (status === 'running' ? level > damage : damage !== 0) setDamage(level)

  const face = result ? pickFace({ downloadMbps: result.downloadMbps, jitterMs: result.jitterMs }) : null
  const verdict = face ? VERDICTS[face] : null
  const place = useVisitorPlace()
  const caption = face ? pickCaption(place, face, CAPTION_DATA) : null

  const server = useServer(status === 'running')
  const [measureCard, cardHeight] = useCardHeight<HTMLDivElement>()
  const timeLeft = useCountdown(status === 'running' ? test.remaining : null)
  const shape: TileShape = status === 'done' ? 'ring' : status === 'error' ? 'pile' : 'gauge'

  let gaugeLabel = 'Speed gauge, ready to test'
  if (status === 'running') gaugeLabel = `Testing download: ${formatMbps(shownMbps)} Mbps`
  if (status === 'done' && result && verdict) {
    const latency = formatMs(result.latencyMs)
    gaugeLabel = `${verdict.label}: ${Math.round(result.downloadMbps)} Mbps download${latency ? `, ${latency} latency` : ''}${server ? `, server in ${server}` : ''}.`
  }
  if (status === 'error' && errorKind) gaugeLabel = ERRORS[errorKind].title

  const statusText =
    status === 'running' ? (test.liveMbps == null ? 'Testing latency…' : 'Testing download…') : 'Ready'

  return (
    <main className="page">
      <a className="site-link" href={SITE_URL}>
        wseem.com
      </a>
      <section className={`popup popup--${status}`} style={{ height: cardHeight }}>
        <div className="popup__inner" ref={measureCard}>
          <header className="popup__header">
            <h1 className="popup__title">Speed Test</h1>
            <ThemeToggle />
          </header>

          <div className="popup__body">
            <div className="gauge" role="img" aria-label={gaugeLabel}>
              <Tiles shape={shape} lit={lit} overflow={overflow} />
              <Cracks level={damage} />

              <div className="gauge__ticks" aria-hidden="true">
                {TICK_LABELS.map((tick) => (
                  <span
                    key={tick.label}
                    className={`gauge__tick ${status === 'running' && position >= TICKS_AT[tick.label] ? 'gauge__tick--passed' : ''}`}
                    style={{ left: `${(tick.left / BOX_WIDTH) * 100}%`, top: `${(tick.top / BOX_HEIGHT) * 100}%` }}
                  >
                    {tick.label}
                  </span>
                ))}
              </div>

              <div className="gauge__readout" aria-hidden="true">
                <Odometer
                  value={liveTarget}
                  decimals={1}
                  sound={status === 'running'}
                  className={`gauge__number ${status === 'idle' ? 'gauge__number--idle' : ''}`}
                />
                <span className="gauge__unit">Mbps</span>
              </div>
              <p className="gauge__status" aria-hidden="true">
                {statusText}
              </p>
              {timeLeft != null && test.liveMbps != null && (
                <p className="gauge__eta" aria-hidden="true">
                  {formatRemaining(timeLeft)}
                </p>
              )}

              {face && <FaceFeatures key={face} face={face} />}

              {status === 'error' && errorKind && (
                <div className="gauge__error">
                  <p className="gauge__error-title">{ERRORS[errorKind].title}</p>
                  <p className="gauge__error-detail">{ERRORS[errorKind].detail}</p>
                </div>
              )}
            </div>

            {status === 'done' && result && verdict && (
              <div className="result">
                <div className="result__download">
                  <Odometer value={result.downloadMbps} decimals={1} className="result__number" rollIn sound />
                  <span className="result__unit">Mbps download</span>
                </div>
                <div className="facts">
                  <p className="facts__row">
                    <Fact label="Server">{server ?? '–'}</Fact>
                  </p>
                  <p className="facts__row">
                    <Fact label="Latency">
                      <Ms ms={result.latencyMs} missing="–" inline />
                    </Fact>
                    <Fact label="Jitter">
                      <Ms ms={result.jitterMs} missing="–" inline />
                    </Fact>
                  </p>
                </div>
                <div className="verdict">
                  <p className="verdict__title">{verdict.title}</p>
                  <p className="verdict__detail">{verdict.detail}</p>
                  {caption && (
                    <p className="verdict__caption">
                      {caption.text}
                      {caption.credit && (
                        <>
                          {' '}
                          <a className="verdict__credit" href={caption.credit.url} target="_blank" rel="noopener noreferrer">
                            @{caption.credit.handle}
                          </a>
                        </>
                      )}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="popup__actions">
            {status === 'running' && (
              <>
                <div className="stats">
                  <Stat label="Latency">
                    <Ms ms={test.latencyMs} />
                  </Stat>
                  <Stat label="Jitter">
                    <Ms ms={test.jitterMs} />
                  </Stat>
                </div>
                <button type="button" className="button button--secondary" onClick={test.cancel}>
                  Cancel
                </button>
              </>
            )}

            {status === 'done' && (
              <>
                <div className="button-row">
                  <a className="button button--secondary" href={LEARN_MORE_URL} target="_blank" rel="noreferrer">
                    Learn more
                  </a>
                  <button type="button" className="button button--primary" onClick={start}>
                    Test again
                  </button>
                </div>
                <a className="feedback" href={FEEDBACK_URL} target="_blank" rel="noreferrer">
                  Feedback
                </a>
              </>
            )}

            {status === 'idle' && (
              <button type="button" className="button button--primary" onClick={start}>
                Start
              </button>
            )}

            {status === 'error' && (
              <button type="button" className="button button--primary" onClick={start}>
                {errorKind === 'cancelled' ? 'Restart' : 'Try again'}
              </button>
            )}
          </div>

          <p className="visually-hidden" aria-live="polite">
            {status === 'done' && verdict ? `${gaugeLabel} ${verdict.title}` : ''}
            {status === 'error' && errorKind ? `${ERRORS[errorKind].title}. ${ERRORS[errorKind].detail}.` : ''}
          </p>
        </div>
      </section>
    </main>
  )
}

export default App
