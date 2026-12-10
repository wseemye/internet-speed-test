import type { Face } from '../logic/pickFace'

export type Credit = { handle: string; url: string } // url = the tweet the line came from
export type Caption = {
  line: string // shown for every face
  byFace?: Partial<Record<Face, string>> // optional: a different line for a given face
  credit?: Credit
}

// City lines: one short, funny line shown under the verdict for visitors from
// that city. The city is the visitor's own (from Cloudflare), not the server's.
//
// To add a line, add an entry to CITY_CAPTIONS:
//   'Brooklyn, NY': { line: 'Your line here.' },
// Keys are "City, ST" in the US and Canada (state or province code) and
// "City, CC" everywhere else (two-letter country code). Case, accents and
// extra spaces don't matter when matching. Keep each line to 90 characters.
//
// If a line came from a reply on Twitter, add a credit so the handle links to
// the tweet: credit: { handle: 'someone', url: 'https://x.com/someone/status/123' }.
//
// Preview any line with ?place=City,ST on the site, e.g. ?place=Brooklyn,NY.

// Key: "City, ST" in the US and Canada ("Brooklyn, NY"), otherwise "City, CC" ("London, GB").
export const CITY_CAPTIONS: Record<string, Caption> = {
  // 'Brooklyn, NY': { line: '…', credit: { handle: 'someone', url: 'https://x.com/someone/status/123' } },
}

// Other names the lookup might return for the same place → the key above.
export const CITY_ALIASES: Record<string, string> = {
  // 'New York City, NY': 'New York, NY',
}

// Fallback when the city has no line. Key: state code ("MD").
export const STATE_CAPTIONS: Record<string, Caption> = {
  // MD: { line: '…' },
}

export const CAPTION_DATA = { cities: CITY_CAPTIONS, aliases: CITY_ALIASES, states: STATE_CAPTIONS }
