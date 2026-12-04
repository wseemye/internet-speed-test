// A tiny physics world for the rubble: tiles are 12 px discs that fall under
// gravity, bounce off the floor, the walls and each other, and get shoved
// by the pointer. Positions are in gauge box px; times in ms.

import { BOX_HEIGHT, BOX_WIDTH, TILE_SIZE } from '../design/tiles'

export type Body = { x: number; y: number; vx: number; vy: number; tilt: number }
export type Pointer = { x: number; y: number; vx: number; vy: number } | null

const R = TILE_SIZE / 2

/** The walls of the world, in gauge box px. Tile centres stay inside. */
export type Bounds = { left: number; right: number; top: number; floor: number }

/** The gauge box itself: the desktop card's rubble stays in here. */
export const BOX_BOUNDS: Bounds = { left: R, right: BOX_WIDTH - R, top: R, floor: BOX_HEIGHT - R - 4 }
const GRAVITY = 0.0011 // same pull as the fall
const AIR = 0.999 // per ms
const FLOOR_FRICTION = 0.985 // per ms while touching the floor
const BOUNCE = 0.3
const REACH = 26 // how close the pointer has to come, px
const SHOVE = 0.006 // push per ms at the pointer's centre
const CARRY = 0.6 // share of the pointer's own speed passed on
const MAX_SPEED = 1.2 // px per ms

/** One impact strong enough to hear: which tile, and how hard (0 to 1). */
export type Hit = { index: number; weight: number }

/** Moves the world on by `dt` ms. Returns the hard landings, for sound. */
export function step(bodies: Body[], pointer: Pointer, dt: number, bounds: Bounds = BOX_BOUNDS): Hit[] {
  const { left, right, top, floor } = bounds
  const hits: Hit[] = []
  for (const b of bodies) {
    if (pointer) {
      const dx = b.x - pointer.x
      const dy = b.y - pointer.y
      const d = Math.hypot(dx, dy)
      if (d < REACH) {
        const push = (1 - d / REACH) * SHOVE * dt
        const nx = d > 0.01 ? dx / d : 0
        const ny = d > 0.01 ? dy / d : -1
        b.vx += nx * push + pointer.vx * CARRY * (1 - d / REACH) * (dt / 16)
        b.vy += ny * push + pointer.vy * CARRY * (1 - d / REACH) * (dt / 16) - push * 0.5
      }
    }
    b.vy += GRAVITY * dt
    const air = Math.pow(AIR, dt)
    b.vx *= air
    b.vy *= air
    const speed = Math.hypot(b.vx, b.vy)
    if (speed > MAX_SPEED) {
      b.vx *= MAX_SPEED / speed
      b.vy *= MAX_SPEED / speed
    }
    b.x += b.vx * dt
    b.y += b.vy * dt
    // Rolling: tiles turn as they slide.
    b.tilt += b.vx * dt * 1.5

    if (b.y > floor) {
      if (b.vy > 0.25) hits.push({ index: bodies.indexOf(b), weight: Math.min(1, b.vy / 0.9) })
      b.y = floor
      b.vy = -b.vy * BOUNCE
      if (Math.abs(b.vy) < 0.02) b.vy = 0
      b.vx *= Math.pow(FLOOR_FRICTION, dt)
    }
    if (b.y < top) {
      b.y = top
      b.vy = Math.abs(b.vy) * BOUNCE
    }
    if (b.x < left || b.x > right) {
      b.x = Math.min(right, Math.max(left, b.x))
      b.vx = -b.vx * BOUNCE
    }
  }

  // Tiles push each other apart and trade momentum along the line between them.
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i]
      const b = bodies[j]
      const dx = b.x - a.x
      const dy = b.y - a.y
      const d = Math.hypot(dx, dy)
      if (d >= TILE_SIZE || d < 0.001) continue
      const nx = dx / d
      const ny = dy / d
      const overlap = (TILE_SIZE - d) / 2
      a.x -= nx * overlap
      a.y -= ny * overlap
      b.x += nx * overlap
      b.y += ny * overlap
      const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
      if (closing < 0) {
        const impulse = (-(1 + BOUNCE) * closing) / 2
        a.vx -= impulse * nx
        a.vy -= impulse * ny
        b.vx += impulse * nx
        b.vy += impulse * ny
      }
    }
  }
  // Keep everything inside after the pushes.
  for (const b of bodies) {
    b.x = Math.min(right, Math.max(left, b.x))
    b.y = Math.min(floor, Math.max(top, b.y))
  }
  return hits
}

/** True once nothing is moving enough to see. */
export function settled(bodies: Body[]): boolean {
  return bodies.every((b) => Math.abs(b.vx) < 0.01 && Math.abs(b.vy) < 0.01)
}

/** Shakes below this, in m/s², are hand tremor, not a shake. */
const SHAKE_THRESHOLD = 3
/** How much of a shake reaches the tiles, px per ms for each m/s². */
const SHAKE_GAIN = 0.035

/**
 * A device shake: every tile is thrown against the motion, a little
 * differently each, so the heap scatters rather than sliding as one block.
 * `ax` and `ay` are in screen directions (right and down). Returns whether it moved anything.
 */
export function shake(bodies: Body[], ax: number, ay: number): boolean {
  if (Math.hypot(ax, ay) < SHAKE_THRESHOLD) return false
  for (const b of bodies) {
    const spread = 0.6 + Math.random() * 0.8
    // Things in a shaken box lag behind the box, so they move against it.
    b.vx -= ax * SHAKE_GAIN * spread
    b.vy -= ay * SHAKE_GAIN * spread + Math.random() * 0.15
  }
  return true
}
