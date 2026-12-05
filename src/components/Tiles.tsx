import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import {
  BOX_BOUNDS,
  DOWN,
  gravityFromTilt,
  settled,
  shake,
  step,
  type Body,
  type Bounds,
  type Gravity,
  type Pointer,
} from '../physics/rubble'
import { playCrack, playSnap } from '../audio/brick'
import {
  FALLS,
  BOX_HEIGHT,
  BOX_WIDTH,
  OVERFLOW_BUMP,
  OVERFLOW_SCALE,
  TILE_COLORS_DARK,
  TILE_COLORS_LIGHT,
  TILE_COUNT,
  TILE_RADIUS,
  TILE_SIZE,
  gaugeCentre,
  gaugeShape,
  pileShape,
  ringShape,
  type TilePlacement,
} from '../design/tiles'
import { MAX_BROKEN } from '../logic/gauge'

function isGaugeShape(shape: TileShape): boolean {
  return shape === 'gauge'
}

export type TileShape = 'gauge' | 'ring' | 'pile'

type Props = {
  shape: TileShape
  /** How many gauge tiles are lit, from the start of the arc. */
  lit: number
  /** Past 100 Mbps: the last tile bumps out and a shimmer runs back. */
  overflow: boolean
  /** Overclock damage from 0 to 1: the tiles at the end of the arc tremble harder as it builds. */
  heat?: number
  /** The gauge gave way: the end tiles burst out of the card. */
  burst?: boolean
}

const shapes: Record<TileShape, TilePlacement[]> = {
  gauge: gaugeShape,
  ring: ringShape,
  pile: pileShape,
}

// Every shape uses the same list of transform functions, so the browser
// interpolates each part (centre, angle, radius) and tiles travel along the circle.
function toTransform({ cx, cy, angle, r, scale }: TilePlacement): string {
  return `translate(${cx}px, ${cy}px) rotate(${angle}deg) translate(0px, ${-r}px) scale(${scale})`
}

const SHIMMER = [
  { index: TILE_COUNT - 2, opacity: 0.6 },
  { index: TILE_COUNT - 3, opacity: 0.35 },
  { index: TILE_COUNT - 4, opacity: 0.15 },
]

function at(x: number, y: number, tilt: number): string {
  return `translate(${x}px, ${y}px) rotate(${tilt}deg) translate(0px, 0px) scale(1)`
}

/** Keyframes for one tile: straight down under gravity, then a tumble off the pile. */
function fallKeyframes(index: number): { keyframes: Keyframe[]; duration: number } {
  const fall = FALLS[index]
  const start = gaugeCentre(index)
  const duration = fall.fallMs + fall.slideMs
  const gravity = 'cubic-bezier(0.55, 0.085, 0.68, 0.53)'
  const keyframes: Keyframe[] = [{ offset: 0, transform: at(start.x, start.y, fall.startTilt), easing: gravity }]
  if (fall.slideMs > 0) {
    keyframes.push({
      offset: fall.fallMs / duration,
      transform: at(fall.impact.x, fall.impact.y, fall.end.tilt / 2),
      easing: 'ease-out',
    })
  }
  keyframes.push({ offset: 1, transform: at(fall.end.x, fall.end.y, fall.end.tilt) })
  return { keyframes, duration }
}

/** When the last tile of the fall has landed, in ms from the start of the fall. */
const LAST_LANDING = Math.max(...FALLS.map((fall, i) => fall.delay + fallKeyframes(i).duration))

/** How long the rubble takes to snap back into the gauge. */
const RISE_MS = 600

/** Phones use the whole screen for the rubble; the desktop card keeps it inside the gauge. */
function isPhone(): boolean {
  return !window.matchMedia?.('(min-width: 600px) and (min-height: 560px)').matches
}

/** Tiles where they sit on the gauge, about to drop. */
function gaugeBodies(): Body[] {
  return FALLS.map((fall, i) => {
    const { x, y } = gaugeCentre(i)
    return { x, y, vx: (Math.random() - 0.5) * 0.05, vy: -Math.random() * 0.05, tilt: fall.startTilt }
  })
}

/**
 * The space between the header and the buttons, edge to edge, in the gauge
 * box's own units, so tiles can roam all of it on a phone.
 */
function screenBounds(svg: SVGSVGElement): Bounds {
  const box = svg.getBoundingClientRect()
  const scale = box.width / BOX_WIDTH || 1
  const r = TILE_SIZE / 2
  const card = svg.closest('.popup')
  const ceiling = card?.querySelector('.popup__header')?.getBoundingClientRect().bottom ?? 0
  const ground = card?.querySelector('.popup__actions')?.getBoundingClientRect().top ?? window.innerHeight
  return {
    left: -box.left / scale + r,
    right: (window.innerWidth - box.left) / scale - r,
    top: (ceiling + 8 - box.top) / scale + r,
    floor: (ground - 8 - box.top) / scale - r,
  }
}

function restingBodies(): Body[] {
  return FALLS.map((fall) => ({ x: fall.end.x, y: fall.end.y, vx: 0, vy: 0, tilt: fall.end.tilt }))
}

type MotionPermission = { requestPermission?: () => Promise<'granted' | 'denied'> }

/** Device motion in screen directions (right, down), in m/s², allowing for a turned screen. */
function screenAcceleration(event: DeviceMotionEvent): { x: number; y: number } | null {
  const a = event.acceleration
  if (a?.x == null || a.y == null) return null
  const angle = ((screen.orientation?.angle ?? 0) * Math.PI) / 180
  // Device axes: x to the right, y up. Turn them to match the screen.
  const x = a.x * Math.cos(angle) + a.y * Math.sin(angle)
  const y = -a.x * Math.sin(angle) + a.y * Math.cos(angle)
  return { x, y: -y }
}

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/** Where a burst tile ends up: flung outward from the gauge, far past the card, spinning a little. */
function burstPlacement(placement: TilePlacement, index: number): TilePlacement {
  const wobble = Math.sin(index * 91.7) * 0.5 + 0.5
  return { ...placement, r: placement.r + 420 + wobble * 200, angle: placement.angle + (wobble - 0.5) * 40, cy: placement.cy + 120 }
}

export function Tiles({ shape, lit, overflow, heat = 0, burst = false }: Props) {
  const broken = isGaugeShape(shape) && burst ? MAX_BROKEN : 0
  const placements = shapes[shape]
  const isGauge = shape === 'gauge'

  const rects = useRef<(SVGRectElement | null)[]>([])
  const running = useRef<Animation[]>([])
  const previous = useRef(shape)
  const svg = useRef<SVGSVGElement | null>(null)
  // Where each rubble tile is now, once the pointer has pushed it around. Null while untouched.
  const bodies = useRef<Body[] | null>(null)

  // Remember which shape the tiles came from. Moves to or from the rubble are
  // animated in script, so the CSS morph stays off for them.
  const [shown, setShown] = useState(shape)
  const [cameFrom, setCameFrom] = useState(shape)
  if (shape !== shown) {
    setCameFrom(shown)
    setShown(shape)
  }
  const cssMorph = cameFrom !== 'pile' && shape !== 'pile'

  // The burst: a hard crack and the tiles snapping loose. Nothing when they come back.
  useEffect(() => {
    if (!burst || shape !== 'gauge') return
    playCrack(101)
    playCrack(202)
    playSnap(3)
  }, [burst, shape])

  useLayoutEffect(() => {
    const from = previous.current
    previous.current = shape
    const falling = from === 'gauge' && shape === 'pile'
    const rising = from === 'pile' && shape === 'gauge'
    if (!falling && !rising) return
    // Where each tile is on screen right now: mid-fall, pushed around, or at rest.
    const moved = rising ? bodies.current : null
    const fallingNow = running.current.some((animation) => animation.playState === 'running')
    const starts = rising
      ? FALLS.map((fall, i) => {
          const body = moved?.[i]
          if (body) return at(body.x, body.y, body.tilt)
          const rect = rects.current[i]
          if (fallingNow && rect) return getComputedStyle(rect).transform
          return at(fall.end.x, fall.end.y, fall.end.tilt)
        })
      : null
    running.current.forEach((animation) => animation.cancel())
    running.current = []
    bodies.current = null
    if (prefersReducedMotion()) return

    if (rising) {
      // Straight back into the gauge, every tile at once, all landing together.
      gaugeShape.forEach((placement, i) => {
        const rect = rects.current[i]
        if (!rect?.animate || !starts) return
        running.current.push(
          rect.animate([{ transform: starts[i] }, { transform: toTransform(placement) }], {
            duration: RISE_MS,
            easing: 'cubic-bezier(0.3, 0, 0.2, 1)',
          }),
        )
      })
      return
    }

    // On phones the physics world drops the tiles itself, all the way down the screen.
    if (isPhone()) return
    FALLS.forEach((fall, i) => {
      const rect = rects.current[i]
      if (!rect?.animate) return
      const { keyframes, duration } = fallKeyframes(i)
      running.current.push(rect.animate(keyframes, { duration, delay: fall.delay, fill: 'backwards' }))
    })
  }, [shape])

  // Rubble play: once the tiles have landed, the pointer (or a finger) shoves
  // them around, and shaking the phone scatters them. On phones the tiles fall
  // to the bottom of the screen and can be pushed anywhere on it.
  useLayoutEffect(() => {
    if (shape !== 'pile' || prefersReducedMotion()) return
    const area = svg.current?.parentElement
    const canvas = svg.current
    if (!area || !canvas) return
    const phone = isPhone()
    const bounds = () => (phone ? screenBounds(canvas) : BOX_BOUNDS)
    // Pointer events come from the whole screen on phones, the gauge on desktop.
    const target: EventTarget = phone ? window : area

    let pointer: Pointer = null
    let lastMove = 0
    let frame = 0
    let last = 0
    const ready = phone ? 0 : performance.now() + LAST_LANDING

    const draw = (world: Body[]) => {
      world.forEach((b, i) => {
        const rect = rects.current[i]
        if (rect) rect.style.transform = at(b.x, b.y, b.tilt)
      })
    }

    const tick = (now: number) => {
      const world = bodies.current
      if (!world) return
      const dt = Math.min(32, now - last)
      last = now
      // The pointer counts only while it is moving.
      const active = pointer && now - lastMove < 80 ? pointer : null
      step(world, active, dt, bounds(), gravity)
      draw(world)
      // Keep running while tilted: gravity sideways means tiles may still slide.
      if (settled(world) && !active) {
        frame = 0
        return
      }
      frame = requestAnimationFrame(tick)
    }

    const wake = (now: number) => {
      if (!bodies.current) bodies.current = restingBodies()
      if (!frame) {
        last = now
        frame = requestAnimationFrame(tick)
      }
    }

    // Shaking the phone scatters the rubble.
    const onMotion = (event: DeviceMotionEvent) => {
      const now = performance.now()
      const a = screenAcceleration(event)
      if (now < ready || !a) return
      if (!bodies.current) bodies.current = restingBodies()
      if (shake(bodies.current, a.x, a.y)) wake(now)
    }
    // Tilting the phone turns gravity, so tiles pour toward the low side.
    let gravity: Gravity = DOWN
    const onTilt = (event: DeviceOrientationEvent) => {
      if (!phone || event.beta == null || event.gamma == null) return
      const next = gravityFromTilt(event.beta, event.gamma, screen.orientation?.angle ?? 0)
      const turned = Math.hypot(next.x - gravity.x, next.y - gravity.y) > 0.03
      gravity = next
      if (turned && performance.now() >= ready) wake(performance.now())
    }

    // Most phones send motion right away. iPhones send it only once the person
    // allows it, which can be asked only from a tap, so the first tap asks.
    const Motion = window.DeviceMotionEvent as unknown as MotionPermission | undefined
    const Orientation = window.DeviceOrientationEvent as unknown as MotionPermission | undefined
    const askForMotion = () => {
      Motion?.requestPermission?.()
        .then((answer) => {
          if (answer === 'granted') window.addEventListener('devicemotion', onMotion)
        })
        .catch(() => {})
      Orientation?.requestPermission?.()
        .then((answer) => {
          if (answer === 'granted') window.addEventListener('deviceorientation', onTilt)
        })
        .catch(() => {})
    }
    window.addEventListener('devicemotion', onMotion)
    window.addEventListener('deviceorientation', onTilt)
    if (Motion?.requestPermission || Orientation?.requestPermission) {
      target.addEventListener('click', askForMotion, { once: true })
    }

    const onMove = (event: PointerEvent) => {
      const now = performance.now()
      const matrix = svg.current?.getScreenCTM()
      if (now < ready || !matrix) return
      const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
      const gap = Math.max(1, now - lastMove)
      pointer = pointer && now - lastMove < 100
        ? { x: local.x, y: local.y, vx: ((local.x - pointer.x) / gap) * 16, vy: ((local.y - pointer.y) / gap) * 16 }
        : { x: local.x, y: local.y, vx: 0, vy: 0 }
      lastMove = now
      wake(now)
    }
    const onLeave = () => {
      pointer = null
    }

    const moveListener = onMove as EventListener
    target.addEventListener('pointermove', moveListener)
    target.addEventListener('pointerleave', onLeave)
    target.addEventListener('pointerup', onLeave)
    target.addEventListener('pointercancel', onLeave)

    // Phones: drop the tiles from the gauge right away, before the first paint.
    if (phone) {
      bodies.current = gaugeBodies()
      draw(bodies.current)
      wake(performance.now())
    }

    return () => {
      target.removeEventListener('pointermove', moveListener)
      target.removeEventListener('pointerleave', onLeave)
      target.removeEventListener('pointerup', onLeave)
      target.removeEventListener('pointercancel', onLeave)
      target.removeEventListener('click', askForMotion)
      window.removeEventListener('devicemotion', onMotion)
      window.removeEventListener('deviceorientation', onTilt)
      cancelAnimationFrame(frame)
    }
  }, [shape])

  return (
    <svg
      ref={svg}
      className="tiles"
      width={BOX_WIDTH}
      height={BOX_HEIGHT}
      viewBox={`0 0 ${BOX_WIDTH} ${BOX_HEIGHT}`}
      aria-hidden="true"
      style={{ '--heat': heat } as CSSProperties}
    >
      {placements.map((placement, i) => {
        const isBroken = isGauge && i >= TILE_COUNT - broken
        const bumped = isGauge && overflow && !isBroken && i === TILE_COUNT - 1
        const place = isBroken
          ? burstPlacement(placement, i)
          : bumped
            ? { ...placement, r: placement.r + OVERFLOW_BUMP, scale: OVERFLOW_SCALE }
            : placement
        const isLit = isGauge && i < lit
        const isHot = isGauge && heat > 0 && !isBroken && i >= TILE_COUNT - MAX_BROKEN
        const style = {
          transform: toTransform(place),
          '--tile-lit-dark': TILE_COLORS_DARK[i],
          '--tile-lit-light': TILE_COLORS_LIGHT[i],
          // A small stagger along the arc makes the tiles chase each other.
          transitionDelay: shape === 'ring' ? `${i * 4}ms` : '0ms',
        } as CSSProperties
        return (
          <rect
            key={i}
            ref={(el) => {
              rects.current[i] = el
            }}
            className={`tile tile--${isLit ? 'lit' : shape === 'gauge' ? 'empty' : shape}${cssMorph ? ' tile--morph' : ''}${isBroken ? ' tile--broken' : ''}${isHot ? ' tile--hot' : ''}`}
            x={-TILE_SIZE / 2}
            y={-TILE_SIZE / 2}
            width={TILE_SIZE}
            height={TILE_SIZE}
            rx={TILE_RADIUS}
            style={style}
          />
        )
      })}
      {isGauge &&
        overflow &&
        SHIMMER.filter(({ index }) => index < TILE_COUNT - broken).map(({ index, opacity }, order) => (
          <rect
            key={`shimmer-${index}`}
            className="tile tile--shimmer"
            x={-TILE_SIZE / 2}
            y={-TILE_SIZE / 2}
            width={TILE_SIZE}
            height={TILE_SIZE}
            rx={TILE_RADIUS}
            style={
              {
                transform: toTransform(gaugeShape[index]),
                '--shimmer-peak': opacity,
                animationDelay: `${order * 120}ms`,
              } as CSSProperties
            }
          />
        ))}
    </svg>
  )
}
