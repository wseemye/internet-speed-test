import { describe, expect, it } from 'vitest'
import { CAPTION_DATA } from '../content/captions'
import { parsePlace, pickCaption, placeFromQuery, placeKey, type CaptionData, type VisitorPlace } from './place'

const DATA: CaptionData = {
  cities: {
    'Brooklyn, NY': {
      line: 'Brooklyn line.',
      byFace: { sad: 'Brooklyn sad line.' },
      credit: { handle: 'someone', url: 'https://x.com/someone/status/1' },
    },
    'Montreal, QC': { line: 'Montreal line.' },
    'New York, NY': { line: 'New York line.' },
    'London, GB': { line: 'London line.' },
  },
  aliases: { 'New York City, NY': 'New York, NY' },
  states: { MD: { line: 'Maryland line.' } },
}

const us = (city: string | null, region: string | null): VisitorPlace => ({ city, region, country: 'US' })

describe('pickCaption', () => {
  it('matches the city exactly', () => {
    expect(pickCaption(us('Brooklyn', 'NY'), 'smile', DATA)).toEqual({
      text: 'Brooklyn line.',
      credit: { handle: 'someone', url: 'https://x.com/someone/status/1' },
    })
  })
  it('ignores case, accents and extra spaces', () => {
    expect(pickCaption(us('  brooklyn ', 'NY'), 'smile', DATA)?.text).toBe('Brooklyn line.')
    expect(pickCaption({ city: 'Montréal', region: 'QC', country: 'CA' }, 'flat', DATA)?.text).toBe('Montreal line.')
  })
  it('follows an alias', () => {
    expect(pickCaption(us('New York City', 'NY'), 'flat', DATA)).toEqual({ text: 'New York line.' })
  })
  it('falls back to the state line', () => {
    expect(pickCaption(us('Towson', 'MD'), 'flat', DATA)?.text).toBe('Maryland line.')
    expect(pickCaption(us(null, 'MD'), 'flat', DATA)?.text).toBe('Maryland line.')
  })
  it('returns null with no city or state line', () => {
    expect(pickCaption(us('Nowhere', 'ZZ'), 'flat', DATA)).toBeNull()
    expect(pickCaption(null, 'flat', DATA)).toBeNull()
  })
  it('only uses state lines in the US and Canada', () => {
    expect(pickCaption({ city: 'Chisinau', region: 'MD', country: 'MD' }, 'flat', DATA)).toBeNull()
  })
  it('uses the line for this face when there is one', () => {
    expect(pickCaption(us('Brooklyn', 'NY'), 'sad', DATA)?.text).toBe('Brooklyn sad line.')
    expect(pickCaption(us('Brooklyn', 'NY'), 'woozy', DATA)?.text).toBe('Brooklyn line.')
  })
  it('matches outside the US on the country', () => {
    expect(pickCaption({ city: 'London', region: 'England', country: 'GB' }, 'smile', DATA)?.text).toBe('London line.')
  })
})

describe('placeKey', () => {
  it('uses the state code in the US and Canada', () => {
    expect(placeKey(us('Brooklyn', 'NY'))).toBe('Brooklyn, NY')
    expect(placeKey({ city: 'Toronto', region: 'ON', country: 'CA' })).toBe('Toronto, ON')
  })
  it('uses the country elsewhere', () => {
    expect(placeKey({ city: 'London', region: 'England', country: 'GB' })).toBe('London, GB')
  })
  it('needs a city', () => {
    expect(placeKey(us(null, 'NY'))).toBeNull()
  })
})

describe('placeFromQuery', () => {
  it('reads a state', () => {
    expect(placeFromQuery('?place=Brooklyn,NY')).toEqual({ city: 'Brooklyn', region: 'NY', country: 'US' })
    expect(placeFromQuery('?place=Toronto,%20on')).toEqual({ city: 'Toronto', region: 'ON', country: 'CA' })
  })
  it('reads a country', () => {
    expect(placeFromQuery('?place=London,GB')).toEqual({ city: 'London', region: null, country: 'GB' })
  })
  it('returns null when missing', () => {
    expect(placeFromQuery('')).toBeNull()
    expect(placeFromQuery('?other=1')).toBeNull()
  })
  it('returns null when malformed', () => {
    expect(placeFromQuery('?place=Brooklyn')).toBeNull()
    expect(placeFromQuery('?place=,NY')).toBeNull()
    expect(placeFromQuery('?place=Brooklyn,New York')).toBeNull()
    expect(placeFromQuery('?place=A,B,C')).toBeNull()
  })
})

describe('parsePlace', () => {
  it('reads a full response and turns the state name into its code', () => {
    const meta = { city: 'Leesburg', region: 'Virginia', country: 'US', colo: { city: 'Dulles' } }
    expect(parsePlace(meta)).toEqual({ city: 'Leesburg', region: 'VA', country: 'US' })
    expect(parsePlace({ city: 'Montréal', region: 'Québec', country: 'CA' })).toEqual({
      city: 'Montréal',
      region: 'QC',
      country: 'CA',
    })
  })
  it('keeps the region name outside the US and Canada', () => {
    expect(parsePlace({ city: 'London', region: 'England', country: 'GB' })?.region).toBe('England')
  })
  it('treats missing fields as null', () => {
    expect(parsePlace({ country: 'US' })).toEqual({ city: null, region: null, country: 'US' })
    expect(parsePlace(null)).toBeNull()
    expect(parsePlace('nope')).toBeNull()
  })
  it('treats empty strings as null', () => {
    expect(parsePlace({ city: '', region: '  ', country: '' })).toEqual({ city: null, region: null, country: null })
  })
})

// Guards over the real lines, so a new submission can't break the layout.
describe('city lines', () => {
  const captions = [...Object.values(CAPTION_DATA.cities), ...Object.values(CAPTION_DATA.states)]
  const lines = captions.flatMap((caption) => [caption.line, ...Object.values(caption.byFace ?? {})])

  it('are 90 characters or fewer', () => {
    for (const line of lines) expect(line.length, line).toBeLessThanOrEqual(90)
  })
  it('credit a tweet', () => {
    for (const { credit } of captions) {
      if (credit) expect(credit.url, credit.handle).toMatch(/^https:\/\/(x|twitter)\.com\//)
    }
  })
  it('have aliases that point to a city line', () => {
    for (const [alias, key] of Object.entries(CAPTION_DATA.aliases)) {
      expect(CAPTION_DATA.cities, alias).toHaveProperty([key])
    }
  })
})
