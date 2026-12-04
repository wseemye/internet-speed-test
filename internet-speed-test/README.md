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
