// The visitor's own city, as Cloudflare sees it, used to pick a city line.
// It is read in the browser and never stored or sent anywhere.

import type { Caption, Credit } from '../content/captions'
import type { Face } from './pickFace'

export type VisitorPlace = { city: string | null; region: string | null; country: string | null }

export type CaptionData = {
  cities: Record<string, Caption>
  aliases: Record<string, string>
  states: Record<string, Caption>
}

export type PickedCaption = { text: string; credit?: Credit }

// Cloudflare gives the full state or province name ("Virginia"); keys use the code.
const US_STATES: Record<string, string> = {
  Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO',
  Connecticut: 'CT', Delaware: 'DE', 'District of Columbia': 'DC', Florida: 'FL', Georgia: 'GA',
  Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA', Kansas: 'KS', Kentucky: 'KY',
  Louisiana: 'LA', Maine: 'ME', Maryland: 'MD', Massachusetts: 'MA', Michigan: 'MI', Minnesota: 'MN',
  Mississippi: 'MS', Missouri: 'MO', Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH',
  'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND',
  Ohio: 'OH', Oklahoma: 'OK', Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI',
  'South Carolina': 'SC', 'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT', Vermont: 'VT',
  Virginia: 'VA', Washington: 'WA', 'West Virginia': 'WV', Wisconsin: 'WI', Wyoming: 'WY',
}

const CA_PROVINCES: Record<string, string> = {
  Alberta: 'AB', 'British Columbia': 'BC', Manitoba: 'MB', 'New Brunswick': 'NB',
  'Newfoundland and Labrador': 'NL', 'Northwest Territories': 'NT', 'Nova Scotia': 'NS', Nunavut: 'NU',
  Ontario: 'ON', 'Prince Edward Island': 'PE', Quebec: 'QC', Saskatchewan: 'SK', Yukon: 'YT',
}

const REGIONS: Record<string, Record<string, string>> = { US: US_STATES, CA: CA_PROVINCES }

/** The US and Canada key on state or province codes. */
function usesRegionCodes(country: string | null): country is string {
  return country != null && Object.hasOwn(REGIONS, country)
}

/** Lower case, no accents, single spaces, ", " between parts: "  Montréal ,QC" → "montreal, qc". */
function norm(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\s*,\s*/g, ', ')
    .trim()
}

/** A trimmed string, or null for anything missing or empty. */
function field(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const text = value.replace(/\s+/g, ' ').trim()
  return text === '' ? null : text
}

/** A value from a map whose keys are compared with `norm`. */
function lookup<T>(map: Record<string, T>, key: string): T | undefined {
  if (Object.hasOwn(map, key)) return map[key]
  const wanted = norm(key)
  return Object.entries(map).find(([name]) => norm(name) === wanted)?.[1]
}

/** "Virginia" → "VA" in the US and Canada; a code passes through. Elsewhere the name is kept. */
function regionCode(region: string | null, country: string | null): string | null {
  if (!region || !usesRegionCodes(country)) return region
  const codes = REGIONS[country]
  const upper = region.toUpperCase()
  if (Object.values(codes).includes(upper)) return upper
  return lookup(codes, region) ?? region
}

/** Turns Cloudflare's /meta JSON into a place. Missing or empty fields become null. */
export function parsePlace(meta: unknown): VisitorPlace | null {
  if (typeof meta !== 'object' || meta === null) return null
  const data = meta as Record<string, unknown>
  const country = field(data.country)?.toUpperCase() ?? null
  return { city: field(data.city), region: regionCode(field(data.region), country), country }
}

const BASE = 'https://speed.cloudflare.com'

/** Asks Cloudflare where the visitor is. Null if it cannot tell; never throws. */
export async function findVisitorPlace(signal?: AbortSignal): Promise<VisitorPlace | null> {
  try {
    const response = await fetch(`${BASE}/meta`, { signal, cache: 'no-store' })
    if (!response.ok) return null
    return parsePlace(await response.json())
  } catch {
    return null
  }
}

/**
 * A preview place from `?place=Brooklyn,NY`. The code after the comma is read
 * as a US state or Canadian province first, then as a country (`?place=London,GB`).
 */
export function placeFromQuery(search: string): VisitorPlace | null {
  const value = new URLSearchParams(search).get('place')
  if (!value) return null
  const parts = value.split(',').map((part) => part.trim())
  if (parts.length !== 2 || !parts[0] || !/^[A-Za-z]{2}$/.test(parts[1])) return null
  const [city, code] = [parts[0].replace(/\s+/g, ' '), parts[1].toUpperCase()]
  const country = Object.keys(REGIONS).find((name) => Object.values(REGIONS[name]).includes(code))
  return country ? { city, region: code, country } : { city, region: null, country: code }
}

/** "Brooklyn, NY" in the US and Canada, "London, GB" elsewhere. Null without a city. */
export function placeKey(place: VisitorPlace): string | null {
  if (!place.city) return null
  if (usesRegionCodes(place.country) && place.region) return `${place.city}, ${place.region}`
  return place.country ? `${place.city}, ${place.country}` : null
}

/** The visitor's line: an alias, then the city, then the state (US and Canada). Null if none. */
export function pickCaption(place: VisitorPlace | null, face: Face, data: CaptionData): PickedCaption | null {
  if (!place) return null
  const key = placeKey(place)
  const alias = key ? lookup(data.aliases, key) : undefined
  let caption = alias ? lookup(data.cities, alias) : undefined
  if (!caption && key) caption = lookup(data.cities, key)
  if (!caption && place.region && usesRegionCodes(place.country)) {
    caption = lookup(data.states, place.region)
  }
  if (!caption) return null
  const text = caption.byFace?.[face] ?? caption.line
  return caption.credit ? { text, credit: caption.credit } : { text }
}
