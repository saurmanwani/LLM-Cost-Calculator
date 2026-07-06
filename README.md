# LLM Cost Calculator

**Estimate and cut your AI bill across providers.** Enter your workload once and compare the real monthly cost of every frontier LLM — then model prompt caching and Caveman-style output compression to see what you'd save.

Live: _(deploy to Vercel)_ · Built by [Saurabh Manwani](https://saurabhmanwani.com)

---

## Problem

Teams pick an LLM by vibes, not unit economics. "GPT-5 vs Claude Opus vs Gemini Flash" is usually argued on quality alone — but at scale the bill is decided by two numbers (input/output price) and three you control (tokens in, tokens out, requests). Nobody does that math before committing, and the difference between the cheapest and priciest capable model is often **10–50×** for the same workload.

## Solution

A single-screen calculator:

- Enter **input tokens / output tokens / requests per month** once.
- See a **live, sorted table** of every model's cost per request, per month, and per year — cheapest highlighted.
- A headline shows how much switching from the priciest to the cheapest saves.
- Two levers model the real cost-cutting techniques:
  - **Prompt caching** — cached input billed at ~10% of input price.
  - **Caveman compression** — a prompt technique that makes the model answer in terse, filler-free style, cutting *output* tokens ~40–65% (chat) with the same underlying reasoning.

## Tradeoffs / decisions

- **One editable pricing file** (`lib/models.ts`) is the single source of truth, dated and sourced — provider prices change, so this is built to be updated in one place rather than scraped live (scraping three providers' pricing pages is brittle and rate-limited).
- **Cache multiplier is a single approximation** (~10%) rather than per-provider exact values — caching discounts vary (Anthropic ~0.1×, OpenAI/Google differ). Kept simple and labelled; precision here is false precision given the other estimates.
- **Client-side only** — no backend, instant, free to host, nothing to leak.

## What I learned

- The output-token multiplier dominates most real workloads, which is exactly why Caveman-style output compression (not prompt-shrinking) is the higher-leverage cost lever.
- Presenting *annual* cost next to monthly changes the decision — the 10–50× spread is invisible per-request and obvious per-year.

## Stack

Next.js (App Router) · TypeScript · Tailwind. No dependencies beyond the framework.

## Run

```bash
bun install
bun dev
```

## Update prices

Edit `lib/models.ts`. Prices are USD per 1M tokens; sources and "as of" date are in the file header.

## Caveman?

The [Caveman prompt](https://github.com/juliusbrussee/caveman) is a viral technique/skill that makes an LLM respond in compressed, filler-free "caveman" style to cut output tokens — the slider here lets you model its impact on your bill.
