# internet-speed-test

## Odometer (rolling text)

Any odometer, rolling-letter or rolling-digit effect (hover labels, counters, page numbers, anything that rolls) uses the one odometer: https://lab.wseem.com/odometer.js. Its source is `public/odometer.js` in wseemye/lab, and its spec and numbers are in `ODOMETER.md` there; it follows the "Register Now" button on devouringdetails.com. Copy that module, or its TypeScript copy, rather than writing a new roll, and do not change its numbers in a copy. Here it is `src/logic/roll.ts`, used by `src/components/Odometer.tsx`.
