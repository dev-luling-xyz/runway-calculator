# Runway Calculator (Agent-first)

Deterministic personal startup runway calculator for AI Agents.  
`formula_id: runway-1` — JSON in, JSON out. No human calculator UI.

## For Agents

1. Read [`agents.json`](./agents.json) and [`agent.md`](./agent.md)
2. Call `POST /compute` or `GET /compute` (local preview), or `require('./compute.js').computeRunway(input)`
3. Verify with [`fixtures.json`](./fixtures.json) (`npm test`)

## Local preview

```bash
cd public/runway-calculator
npm test
npm start   # http://127.0.0.1:8791 on this box (see LOCAL-RUNWAY.md)
```

See `/workspace/dev.luling.xyz/LOCAL-RUNWAY.md`.

## Status bands

| Status | Runway | Code |
|--------|--------|------|
| safe | ≥ 12 months | SAFE_SOLID |
| caution | 6–11 months | CAUTION_KEEP_JOB |
| danger | &lt; 6 months | DANGER_DO_NOT_QUIT |

## Production

Static contracts ship on Cloudflare Pages at  
https://dev.luling.xyz/runway-calculator/  
`/compute` needs the local Node server (or a future edge function); pure `compute.js` always works offline.
