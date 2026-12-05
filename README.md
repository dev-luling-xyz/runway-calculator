# runway-calculator (startup-runway)

> Deterministic personal startup runway calculator for AI Agents. JSON in, JSON out. No human form.

- Source: https://github.com/dev-luling-xyz/runway-calculator
- Registry: [`agents.json`](./agents.json) · [`llms.txt`](./llms.txt) · [`agent.md`](./agent.md)
- Schemas: [`schemas/input.json`](./schemas/input.json), [`schemas/output.json`](./schemas/output.json)
- Golden tests: [`fixtures.json`](./fixtures.json)

## Compute

- `POST https://dev.luling.xyz/api/runway-calculator/compute` — JSON body, `Content-Type: application/json`
- `GET  https://dev.luling.xyz/api/runway-calculator/compute?rent=1000&emergency_fund=12000&...`
- `GET  https://dev.luling.xyz/healthz` — service + route list
- Or `require('./compute.js').computeRunway(input)` in Node

The route runs in `src/worker.mjs` and imports `compute.js`, so the API and the
fixtures exercise the same function.

## Formula

`formula_id: runway-1` (deterministic)

- monthly_burn = rent + food + utilities + insurance + transportation + other
- project_costs = domain + software + ads
- total_monthly_burn = monthly_burn + project_costs
- total_funds = emergency_fund + investments
- runway_months = floor(total_funds / total_monthly_burn) if burn > 0 else 0
- status: >=12 safe / >=6 caution / else danger
- recommendation_code: SAFE_SOLID | CAUTION_KEEP_JOB | DANGER_DO_NOT_QUIT
- target: required = burn × target_months; additional = max(0, required − funds); months_to_save = ceil(additional / savings_rate)

## Response envelope

Success: `{ ok: true, result, human_summary, meta: { tool, version, formula_id, inputs_normalized } }`  
Error:   `{ ok: false, code, message, hint? }`

## Local

```bash
npm test          # fixtures against compute.js (root `npm test` adds the Worker route)
npm run dev       # wrangler dev, serves public/ + /api/*
```

See [`../../LOCAL-DEV.md`](../../LOCAL-DEV.md).
