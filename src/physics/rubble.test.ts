import { describe, expect, it } from 'vitest'
import { BOX_HEIGHT, BOX_WIDTH, TILE_SIZE } from '../design/tiles'
import { gravityFromTilt, settled, shake, step, type Body } from './rubble'

const body = (x: number, y: number): Body => ({ x, y, vx: 0, vy: 0, tilt: 0 })

describe('rubble physics', () => {
  it('lets a tile fall to the floor and stay inside the box', () => {
    const bodies = [body(100, 20)]
    for (let i = 0; i < 300; i++) step(bodies, null, 16)
    expect(bodies[0].y).toBeGreaterThan(BOX_HEIGHT - TILE_SIZE - 6)
    expect(bodies[0].y).toBeLessThanOrEqual(BOX_HEIGHT)
    expect(settled(bodies)).toBe(true)
  })

  it('pushes a tile away from the pointer', () => {
    const bodies = [body(100, 150)]
    step(bodies, { x: 90, y: 150, vx: 0, vy: 0 }, 16)
    expect(bodies[0].vx).toBeGreaterThan(0)
  })

  it('keeps tiles from overlapping', () => {
    const bodies = [body(100, 150), body(104, 150)]
    step(bodies, null, 16)
    expect(Math.hypot(bodies[1].x - bodies[0].x, bodies[1].y - bodies[0].y)).toBeGreaterThanOrEqual(TILE_SIZE - 0.01)
  })

  it('never lets a fast tile escape the walls', () => {
    const bodies = [{ x: 10, y: 100, vx: -5, vy: -5, tilt: 0 }]
    for (let i = 0; i < 20; i++) step(bodies, null, 16)
    expect(bodies[0].x).toBeGreaterThanOrEqual(TILE_SIZE / 2)
    expect(bodies[0].x).toBeLessThanOrEqual(BOX_WIDTH - TILE_SIZE / 2)
    expect(bodies[0].y).toBeGreaterThanOrEqual(TILE_SIZE / 2)
  })
  it('ignores tiny motion and throws tiles against a real shake', () => {
    const bodies = [body(100, 150), body(140, 150)]
    expect(shake(bodies, 1, 0)).toBe(false)
    expect(bodies[0].vx).toBe(0)
    expect(shake(bodies, 12, 0)).toBe(true)
    expect(bodies.every((b) => b.vx < 0)).toBe(true)
  })
  it('falls toward whichever edge gravity points at', () => {
    const bodies = [body(100, 100)]
    for (let i = 0; i < 300; i++) step(bodies, null, 16, { left: 6, right: 258, top: 6, floor: 206 }, { x: 1, y: 0 })
    expect(bodies[0].x).toBeCloseTo(258)
  })
})

describe('gravityFromTilt', () => {
  it('points down when the phone is upright', () => {
    const g = gravityFromTilt(90, 0, 0)
    expect(g.x).toBeCloseTo(0)
    expect(g.y).toBeCloseTo(1)
  })
  it('points right when the phone leans right', () => {
    expect(gravityFromTilt(30, 40, 0).x).toBeGreaterThan(0.5)
  })
  it('follows a turned screen', () => {
    // Upright phone, screen turned to landscape: down the phone is now sideways on screen.
    const g = gravityFromTilt(90, 0, 90)
    expect(Math.abs(g.x)).toBeCloseTo(1)
    expect(g.y).toBeCloseTo(0)
  })
})
