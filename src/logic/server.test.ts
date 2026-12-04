import { describe, expect, it } from 'vitest'
import { coloFromTrace, serverName } from './server'

describe('serverName', () => {
  it('turns a known code into a city', () => {
    expect(serverName('ewr')).toBe('Newark, NJ, US')
    expect(serverName('LHR')).toBe('London, GB')
  })
  it('keeps an unknown code as is', () => {
    expect(serverName('XYZ')).toBe('XYZ')
  })
})

describe('coloFromTrace', () => {
  it('reads the colo line', () => {
    expect(coloFromTrace('fl=1\nh=speed.cloudflare.com\ncolo=SIN\nhttp=http/2')).toBe('SIN')
  })
  it('returns null without one', () => {
    expect(coloFromTrace('fl=1\n')).toBeNull()
  })
})
