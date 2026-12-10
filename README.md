# Speed test

An unofficial redesign concept of an internet speed test. The gauge is built
from rounded-square tiles that light up while the test runs, then slide into a
pixel face that gives the verdict. The real numbers (download, latency, jitter)
sit below the face.

Measurements run in the browser against Cloudflare's edge using
[@cloudflare/speedtest](https://github.com/cloudflare/speedtest). There is no
backend. It will be live at speed.wseem.com.

## Run it

```bash
npm install
npm run dev      # local dev server with hot reload
npm run build    # type-check and bundle into dist/
npm run preview  # serve the built dist/ locally
```

Built with Vite, React and TypeScript.

## City lines

After a test, a short line about the visitor's own city can show under the
verdict. Lines live in `src/content/captions.ts`.

- **Add a line**: add an entry to `CITY_CAPTIONS`, like
  `'Brooklyn, NY': { line: 'Your line.' }`. Keep it to 90 characters (a test
  checks). Add `byFace: { sad: '…' }` to say something different for one face.
- **Keys**: `"City, ST"` in the US and Canada (state or province code),
  `"City, CC"` everywhere else (two-letter country code, e.g. `"London, GB"`).
  Case, accents and extra spaces don't matter.
- **Aliases**: if Cloudflare names a place differently from your key, map that
  name to the key in `CITY_ALIASES`, e.g. `'New York City, NY': 'New York, NY'`.
- **State fallback**: a line in `STATE_CAPTIONS` (keyed by state code, e.g.
  `MD`) shows for anyone in that state whose city has no line.
- **Credits**: for a line from a Twitter reply, add
  `credit: { handle: 'someone', url: 'https://x.com/someone/status/123' }`.
  The handle links to the tweet.
- **Preview**: open the site with `?place=Brooklyn,NY` (or `?place=London,GB`)
  to see the line for any place.

Your city is read in your browser from Cloudflare's test response and is never
stored or sent anywhere.
