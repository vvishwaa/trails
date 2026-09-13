# GTM Dashboard

A Next.js dashboard that connects to Attio, Pylon, Linear, and Asana and shows,
per integration, whether it's configured, whether the connection succeeds,
and a small sample of live data.

This first pass wires up the integrations and proves data flows end-to-end.
It's intentionally barebones — no unified pipeline/metrics view yet — so the
next step is deciding what each card should actually surface (deal stages,
ticket SLAs, cycle burndown, project status, etc.) once real data is visible.

## Setup

1. `npm install`
2. `cp .env.example .env.local` and fill in the keys/tokens you have. Any
   integration left blank shows as "Not configured" instead of erroring.
3. `npm run dev` and open http://localhost:3000

## How each integration is wired

All calls happen server-side (`lib/integrations/*.js`) so credentials never
reach the browser. The dashboard's initial load and its "Refresh" button both
go through the same aggregator (`app/api/status/route.js`).

| Service | Env var | Auth | Docs |
| --- | --- | --- | --- |
| Attio | `ATTIO_API_KEY` | `Authorization: Bearer <key>` | Workspace Settings → API & Webhooks |
| Pylon | `PYLON_API_KEY` | `Authorization: Bearer <key>` | Settings → API Keys |
| Linear | `LINEAR_API_KEY` | `Authorization: <key>` (no `Bearer` prefix) | Settings → API → Personal API keys |
| Asana | `ASANA_ACCESS_TOKEN` | `Authorization: Bearer <token>` | My Settings → Apps → Manage Developer Apps → Personal Access Tokens |

Each `lib/integrations/<service>.js` file exports a single `get*Status()`
function that returns `{ name, configured, connected, error?, sample? }`. Add
a new integration by following the same shape and registering it in
`lib/integrations/index.js`.

## Known limitation

This was built in a sandboxed environment whose network policy blocks
`npm install` from reaching the npm registry, so `next dev`/`next build`
could not be run or verified here. The code follows standard Next.js 14
App Router conventions; run `npm install && npm run dev` locally to verify
before deploying.
