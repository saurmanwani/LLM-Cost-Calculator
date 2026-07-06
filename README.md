<div align="center">

# LLM Cost Calculator

**Estimate & cut your AI bill across providers.**
Enter your workload once, compare the real per-token cost of every frontier LLM, and model prompt caching and Caveman-style output compression to see what you'd save.

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind](https://img.shields.io/badge/Tailwind-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-E0432A?style=for-the-badge)](#license)

[Live demo](#) · Built by [Saurabh Manwani](https://saurabhmanwani.com)

</div>

---

## Why

Teams pick an LLM by vibes, not unit economics. "GPT-5 vs Claude Opus vs Gemini Flash" is argued on quality alone — but at scale the bill is decided by two numbers you don't control (input/output price) and three you do (tokens in, tokens out, requests). Almost nobody does that math before committing, and the spread between the cheapest and priciest *capable* model for the same workload is routinely **10–50×**.

This is a single-screen tool that does the math the moment you type.

---

## Features

### Instant comparison
- Enter **input tokens / output tokens / requests** once — everything recomputes live.
- Choose the request cap period: **per day / week / month**.
- Sorted table of every model's cost **per request, per period, and per year**, cheapest highlighted.
- A headline shows the savings from switching off the priciest capable model.

### Two real cost-cutting levers
- **Prompt caching** — cached input billed at ~10% of input price; slide to your cache-hit rate.
- **Caveman compression** — a prompt technique that makes the model answer in terse, filler-free style, cutting *output* tokens ~40–65% for chat with the same underlying reasoning. (See [About Caveman](#about-caveman).)

### Live prices, on demand
- **Refresh prices** pulls current values from [OpenRouter](https://openrouter.ai/)'s public API — no key required.
- Built-in prices are the fallback, dated and sourced in [`lib/models.ts`](lib/models.ts).

### Shareable scenarios
- Every input is mirrored to the URL, so **Copy scenario link** produces a link that reopens the exact workload you configured.

### Private by design
- No analytics, no tracking, no accounts. Your numbers never leave the browser except the anonymous, keyless price lookup.

---

## Quick Start

### Prerequisites
- [Bun](https://bun.sh/) (or Node ≥ 18 with `npm`/`pnpm`)

### Install & run

```bash
bun install
bun dev            # http://localhost:3000
```

### Build for production

```bash
bun run build
bun start
```

No environment variables are required — the app runs fully offline on its built-in prices, and the live-price refresh uses OpenRouter's public, keyless endpoint.

---

## Architecture

### Tech stack

| Layer      | Choice                                    |
| ---------- | ----------------------------------------- |
| Framework  | Next.js 15 (App Router)                   |
| UI         | React 19, TypeScript                      |
| Styling    | Tailwind CSS 3.4 (custom "Instrument" design tokens) |
| Fonts      | Fraunces · Hanken Grotesk · JetBrains Mono (via `next/font`) |
| Data       | Static pricing table + on-demand OpenRouter refresh |
| Hosting    | Any Node host / Vercel (static + one edge route) |

### Project structure

```
llm-cost-calculator/
├── app/
│   ├── api/
│   │   └── prices/route.ts   # live price refresh — cached 10 min, rate-limited, timed out
│   ├── globals.css           # design tokens (paper / ink / vermilion)
│   ├── icon.svg              # favicon
│   ├── layout.tsx            # fonts + metadata
│   └── page.tsx              # the calculator (client component)
├── lib/
│   └── models.ts             # pricing source of truth — USD per 1M tokens
├── next.config.mjs           # security headers + Content-Security-Policy
├── tailwind.config.ts
└── package.json
```

---

## API Reference

| Method | Endpoint      | Auth | Description                                                                 |
| ------ | ------------- | ---- | --------------------------------------------------------------------------- |
| `GET`  | `/api/prices` | none | Refresh model prices from OpenRouter's public API. Server-cached 10 min, rate-limited 30 req/min per IP, 6 s upstream timeout. |

**Sample response**

```json
{
  "ok": true,
  "source": "OpenRouter",
  "matched": 9,
  "total": 13,
  "updated": {
    "opus-4-8": { "input": 5, "output": 25 },
    "gemini-2-5-flash-lite": { "input": 0.1, "output": 0.4 }
  }
}
```

On failure the route returns `{ "ok": false, "error": "…" }` with a `502`/`429` status and a generic message — upstream error detail is logged server-side, never returned to the client.

---

## How the math works

```
perRequest = inputTokens  × inputPrice  × ((1 − cacheFrac) + cacheFrac × 0.10)
           + outputTokens × (1 − cavemanFrac) × outputPrice     // prices are $/1M tokens
perPeriod  = perRequest × requests
perYear    = perPeriod × { day: 365, week: 52, month: 12 }
```

The **output multiplier dominates** most real workloads — which is exactly why output compression (Caveman), not prompt-shrinking, is the higher-leverage lever.

---

## Updating prices

Prices live in one place — [`lib/models.ts`](lib/models.ts) — as USD per 1M tokens, with the "as of" date and sources in the file header. Provider pricing changes often, so this is built to be edited in one file rather than scraped live (scraping three providers' pricing pages is brittle and rate-limited). Use **Refresh prices** in the UI for a live cross-check.

---

## Security

- **Hardened HTTP headers** on every response — Content-Security-Policy (`'unsafe-eval'` in dev only), HSTS, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `nosniff`, Referrer-Policy, Permissions-Policy; `poweredByHeader` disabled.
- **Rate-limited API** — `/api/prices` is capped per IP and backed by a 10-minute server cache and a 6 s upstream timeout, so it can't be used to hammer OpenRouter or the origin.
- **No secret exposure** — no keys are required or stored; upstream errors are logged server-side and never surfaced to the client; `.env*` is git-ignored.

---

## Deployment

Deploys to [Vercel](https://vercel.com/) with zero config:

1. Push this repo to GitHub (done).
2. **Import Project** in Vercel and select the repo.
3. Framework preset auto-detects **Next.js** — no env vars needed.
4. Deploy. Update the **Live demo** link at the top of this README with the resulting URL.

---

## About Caveman

The [Caveman prompt](https://github.com/juliusbrussee/caveman) is a viral technique that instructs an LLM to answer in compressed, filler-free "caveman" style — dropping articles and pleasantries to cut output tokens without changing the substance. Since output tokens are the expensive half of most bills, the slider here lets you model its impact on your specific workload.

---

## License

Released under the [MIT License](LICENSE). Do what you like with it.

---

<div align="center">
<sub>Built by <a href="https://saurabhmanwani.com">Saurabh Manwani</a> — Principal PM who builds AI products.</sub>
</div>
