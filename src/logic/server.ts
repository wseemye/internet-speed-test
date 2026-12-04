// Which Cloudflare data centre served the test. Cloudflare names each one by
// its nearest airport code ("colo"); this turns the code into a place name.

const PLACES: Record<string, string> = {
  // United States
  ATL: 'Atlanta, GA, US', BOS: 'Boston, MA, US', DEN: 'Denver, CO, US', DFW: 'Dallas, TX, US',
  EWR: 'Newark, NJ, US', IAD: 'Ashburn, VA, US', LAX: 'Los Angeles, CA, US', MIA: 'Miami, FL, US',
  MSP: 'Minneapolis, MN, US', ORD: 'Chicago, IL, US', PDX: 'Portland, OR, US', PHX: 'Phoenix, AZ, US',
  SEA: 'Seattle, WA, US', SFO: 'San Francisco, CA, US', SJC: 'San Jose, CA, US', IAH: 'Houston, TX, US',
  LAS: 'Las Vegas, NV, US', SLC: 'Salt Lake City, UT, US', DTW: 'Detroit, MI, US', CLT: 'Charlotte, NC, US',
  PHL: 'Philadelphia, PA, US', MCI: 'Kansas City, MO, US', STL: 'St. Louis, MO, US', BNA: 'Nashville, TN, US',
  JAX: 'Jacksonville, FL, US', TPA: 'Tampa, FL, US', MCO: 'Orlando, FL, US', SAN: 'San Diego, CA, US',
  SMF: 'Sacramento, CA, US', PIT: 'Pittsburgh, PA, US', CMH: 'Columbus, OH, US', IND: 'Indianapolis, IN, US',
  RIC: 'Richmond, VA, US', OMA: 'Omaha, NE, US', HNL: 'Honolulu, HI, US', ANC: 'Anchorage, AK, US',
  // Canada
  YUL: 'Montréal, QC, CA', YVR: 'Vancouver, BC, CA', YYZ: 'Toronto, ON, CA', YYC: 'Calgary, AB, CA',
  YOW: 'Ottawa, ON, CA', YWG: 'Winnipeg, MB, CA', YXE: 'Saskatoon, SK, CA',
  // Australia and New Zealand
  BNE: 'Brisbane, QLD, AU', MEL: 'Melbourne, VIC, AU', PER: 'Perth, WA, AU', SYD: 'Sydney, NSW, AU',
  ADL: 'Adelaide, SA, AU', AKL: 'Auckland, NZ',
  // India
  AMD: 'Ahmedabad, GJ, IN', BLR: 'Bangalore, KA, IN', BOM: 'Mumbai, MH, IN', CCU: 'Kolkata, WB, IN',
  COK: 'Kochi, KL, IN', DEL: 'New Delhi, DL, IN', HYD: 'Hyderabad, TG, IN', MAA: 'Chennai, TN, IN',
  // Everywhere else: city and country
  AMS: 'Amsterdam, NL', ARN: 'Stockholm, SE', BCN: 'Barcelona, ES', BKK: 'Bangkok, TH',
  BRU: 'Brussels, BE', CAI: 'Cairo, EG', CDG: 'Paris, FR', CGK: 'Jakarta, ID', CMB: 'Colombo, LK',
  CPH: 'Copenhagen, DK', CPT: 'Cape Town, ZA', DOH: 'Doha, QA', DUB: 'Dublin, IE', DUS: 'Düsseldorf, DE',
  DXB: 'Dubai, AE', EZE: 'Buenos Aires, AR', FRA: 'Frankfurt, DE', GIG: 'Rio de Janeiro, BR',
  GRU: 'São Paulo, BR', HAM: 'Hamburg, DE', HEL: 'Helsinki, FI', HKG: 'Hong Kong, HK', ICN: 'Seoul, KR',
  IST: 'Istanbul, TR', JED: 'Jeddah, SA', JNB: 'Johannesburg, ZA', KHI: 'Karachi, PK', KIX: 'Osaka, JP',
  KUL: 'Kuala Lumpur, MY', LHR: 'London, GB', LIS: 'Lisbon, PT', LOS: 'Lagos, NG', MAD: 'Madrid, ES',
  MAN: 'Manchester, GB', MCT: 'Muscat, OM', MEX: 'Mexico City, MX', MNL: 'Manila, PH', MRS: 'Marseille, FR',
  MUC: 'Munich, DE', MXP: 'Milan, IT', NBO: 'Nairobi, KE', NRT: 'Tokyo, JP', OSL: 'Oslo, NO',
  PRG: 'Prague, CZ', RUH: 'Riyadh, SA', SCL: 'Santiago, CL', SIN: 'Singapore, SG', TLV: 'Tel Aviv, IL',
  TPE: 'Taipei, TW', VIE: 'Vienna, AT', WAW: 'Warsaw, PL', ZRH: 'Zürich, CH', BAH: 'Manama, BH',
  KWI: 'Kuwait City, KW', LHE: 'Lahore, PK', ISB: 'Islamabad, PK', DAC: 'Dhaka, BD',
  SGN: 'Ho Chi Minh City, VN', HAN: 'Hanoi, VN', BOG: 'Bogotá, CO', LIM: 'Lima, PE',
}

/** "EWR" → "Newark, NJ, US": city, state where useful, country. Unknown codes are shown as the code. */
export function serverName(colo: string): string {
  const code = colo.trim().toUpperCase()
  return PLACES[code] ?? code
}

/** Reads `colo=XXX` out of a Cloudflare trace response. */
export function coloFromTrace(text: string): string | null {
  const match = /^colo=([A-Za-z]{3})$/m.exec(text)
  return match ? match[1].toUpperCase() : null
}

const BASE = 'https://speed.cloudflare.com'

/** Asks Cloudflare which data centre is answering. Null if it cannot tell. */
export async function findServer(signal?: AbortSignal): Promise<string | null> {
  try {
    // The test endpoint sends the data centre in a header.
    const response = await fetch(`${BASE}/__down?bytes=0`, { signal, cache: 'no-store' })
    const colo = response.headers.get('cf-meta-colo')
    if (colo) return serverName(colo)
  } catch {
    // Fall through to the trace page.
  }
  try {
    const response = await fetch(`${BASE}/cdn-cgi/trace`, { signal, cache: 'no-store' })
    const colo = coloFromTrace(await response.text())
    if (colo) return serverName(colo)
  } catch {
    // No server name; the card shows a dash.
  }
  return null
}
