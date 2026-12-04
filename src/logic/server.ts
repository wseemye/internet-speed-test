// Which Cloudflare data centre served the test. Cloudflare names each one by
// its nearest airport code ("colo"); this turns the code into a city name.

const CITIES: Record<string, string> = {
  AMS: 'Amsterdam', ARN: 'Stockholm', ATL: 'Atlanta', BCN: 'Barcelona', BKK: 'Bangkok',
  BLR: 'Bangalore', BNE: 'Brisbane', BOM: 'Mumbai', BOS: 'Boston', BRU: 'Brussels',
  CAI: 'Cairo', CDG: 'Paris', CGK: 'Jakarta', CMB: 'Colombo', CPH: 'Copenhagen',
  CPT: 'Cape Town', DEL: 'New Delhi', DEN: 'Denver', DFW: 'Dallas', DOH: 'Doha',
  DUB: 'Dublin', DUS: 'Düsseldorf', DXB: 'Dubai', EWR: 'Newark', EZE: 'Buenos Aires',
  FRA: 'Frankfurt', GIG: 'Rio de Janeiro', GRU: 'São Paulo', HAM: 'Hamburg', HEL: 'Helsinki',
  HKG: 'Hong Kong', HYD: 'Hyderabad', IAD: 'Ashburn', ICN: 'Seoul', IST: 'Istanbul',
  JED: 'Jeddah', JNB: 'Johannesburg', KHI: 'Karachi', KIX: 'Osaka', KUL: 'Kuala Lumpur',
  LAX: 'Los Angeles', LHR: 'London', LIS: 'Lisbon', LOS: 'Lagos', MAA: 'Chennai',
  MAD: 'Madrid', MAN: 'Manchester', MCT: 'Muscat', MEL: 'Melbourne', MEX: 'Mexico City',
  MIA: 'Miami', MNL: 'Manila', MRS: 'Marseille', MSP: 'Minneapolis', MUC: 'Munich',
  MXP: 'Milan', NBO: 'Nairobi', NRT: 'Tokyo', ORD: 'Chicago', OSL: 'Oslo',
  PDX: 'Portland', PER: 'Perth', PHX: 'Phoenix', PRG: 'Prague', RUH: 'Riyadh',
  SCL: 'Santiago', SEA: 'Seattle', SFO: 'San Francisco', SIN: 'Singapore', SJC: 'San Jose',
  SYD: 'Sydney', TLV: 'Tel Aviv', TPE: 'Taipei', VIE: 'Vienna', WAW: 'Warsaw',
  YUL: 'Montréal', YVR: 'Vancouver', YYZ: 'Toronto', ZRH: 'Zürich', AKL: 'Auckland',
  BAH: 'Bahrain', KWI: 'Kuwait City', LHE: 'Lahore', ISB: 'Islamabad', DAC: 'Dhaka',
  CCU: 'Kolkata', AMD: 'Ahmedabad', COK: 'Kochi', SGN: 'Ho Chi Minh City', HAN: 'Hanoi',
}

/** "EWR" → "Newark". Unknown codes are shown as the code itself. */
export function serverName(colo: string): string {
  const code = colo.trim().toUpperCase()
  return CITIES[code] ?? code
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
