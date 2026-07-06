"use client";

import { useEffect, useMemo, useState } from "react";
import { MODELS, PRICES_UPDATED, CACHE_READ_MULTIPLIER } from "@/lib/models";

type LivePrices = Record<string, { input: number; output: number }>;
type Period = "day" | "week" | "month";
const PERIOD_PER_YEAR: Record<Period, number> = { day: 365, week: 52, month: 12 };

function money(n: number) {
  if (n === 0) return "$0";
  if (n < 0.01) return "<$0.01";
  if (n < 1000) return `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  return `$${Math.round(n).toLocaleString()}`;
}

function Field({ label, hint, value, onChange }: { label: string; hint?: string; value: number; onChange: (n: number) => void }) {
  return (
    <label className="group flex flex-col gap-2">
      <span className="telemetry">{label}</span>
      <div className="flex items-center gap-2 rounded-md border border-rule bg-ink/[0.03] px-3 py-2.5 transition-colors focus-within:border-signal focus-within:bg-transparent">
        <input
          type="number"
          min={0}
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => onChange(Math.max(0, Number(e.target.value)))}
          className="w-full bg-transparent font-mono text-lg text-ink focus:outline-none"
        />
        <span aria-hidden className="text-ink-soft/50 transition-colors group-focus-within:text-signal">✎</span>
      </div>
      {hint && <span className="font-body text-xs text-ink-soft">{hint}</span>}
    </label>
  );
}

function Slider({ label, value, onChange, max, suffix }: { label: string; value: number; onChange: (n: number) => void; max: number; suffix: string }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="telemetry flex justify-between">
        <span>{label}</span>
        <span className="text-signal">{value}{suffix}</span>
      </span>
      <input type="range" min={0} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="accent-signal" />
    </label>
  );
}

export default function Home() {
  const [inTok, setInTok] = useState(2500);
  const [outTok, setOutTok] = useState(400);
  const [reqs, setReqs] = useState(50000);
  const [period, setPeriod] = useState<Period>("month");
  const [cached, setCached] = useState(0);
  const [caveman, setCaveman] = useState(0);
  const [ready, setReady] = useState(false);

  const [live, setLive] = useState<LivePrices>({});
  const [refreshing, setRefreshing] = useState(false);
  const [liveNote, setLiveNote] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const num = (k: string, d: number) => {
      const raw = p.get(k);
      const v = Number(raw);
      return raw !== null && Number.isFinite(v) ? Math.max(0, v) : d;
    };
    setInTok(num("in", 2500));
    setOutTok(num("out", 400));
    setReqs(num("req", 50000));
    setCached(num("cache", 0));
    setCaveman(num("cav", 0));
    const pd = p.get("pd");
    if (pd === "day" || pd === "week" || pd === "month") setPeriod(pd);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const p = new URLSearchParams({ in: String(inTok), out: String(outTok), req: String(reqs), pd: period, cache: String(cached), cav: String(caveman) });
    window.history.replaceState(null, "", `?${p.toString()}`);
  }, [ready, inTok, outTok, reqs, period, cached, caveman]);

  async function refreshPrices() {
    setRefreshing(true);
    setLiveNote("");
    try {
      const r = await fetch("/api/prices");
      const d = await r.json();
      if (d.ok) {
        setLive(d.updated);
        setLiveNote(`Live from ${d.source} · ${d.matched}/${d.total} models updated just now`);
      } else setLiveNote("Couldn't refresh — showing built-in prices.");
    } catch {
      setLiveNote("Couldn't refresh — showing built-in prices.");
    } finally {
      setRefreshing(false);
    }
  }

  function copyLink() {
    const p = new URLSearchParams({ in: String(inTok), out: String(outTok), req: String(reqs), pd: period, cache: String(cached), cav: String(caveman) });
    navigator.clipboard?.writeText(`${window.location.origin}${window.location.pathname}?${p.toString()}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  const rows = useMemo(() => {
    const cachedFrac = cached / 100;
    const cavemanFrac = caveman / 100;
    return MODELS.map((m) => {
      const price = live[m.id] ?? { input: m.input, output: m.output };
      const inputCost = (inTok / 1e6) * price.input * ((1 - cachedFrac) + cachedFrac * CACHE_READ_MULTIPLIER);
      const outputCost = ((outTok * (1 - cavemanFrac)) / 1e6) * price.output;
      const perReq = inputCost + outputCost;
      const perPeriod = perReq * reqs;
      const annual = perPeriod * PERIOD_PER_YEAR[period];
      return { ...m, input: price.input, output: price.output, perReq, perPeriod, annual, isLive: Boolean(live[m.id]) };
    }).sort((a, b) => a.perPeriod - b.perPeriod);
  }, [inTok, outTok, reqs, period, cached, caveman, live]);

  const cheapest = rows[0];
  const priciest = rows[rows.length - 1];
  const savings = priciest && cheapest ? priciest.perPeriod - cheapest.perPeriod : 0;
  const savingsPct = priciest?.perPeriod ? Math.round((savings / priciest.perPeriod) * 100) : 0;

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-12 md:px-10 md:py-16">
      <header>
        <p className="telemetry flex items-center gap-2">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-signal" />
          llm cost calculator
        </p>
        <h1 className="mt-4 font-display text-4xl font-light leading-tight text-ink md:text-6xl">
          Estimate &amp; cut your <span className="italic">AI bill</span> across providers.
        </h1>
        <p className="mt-4 max-w-2xl font-body text-lg text-ink-soft">
          Edit the three numbers below, then compare the real cost of every frontier model — and see
          what prompt caching and Caveman-style output compression would save you.
        </p>
        <p className="mt-3 max-w-2xl font-body text-sm text-ink-soft">
          <span className="text-signal">Note:</span> these are <strong>API (pay-per-token) prices for developers</strong> —
          not the ChatGPT Plus, Claude Pro, or Gemini subscription plans you pay for as a consumer.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={copyLink}
              className="rounded-full border border-ink/70 px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-ink transition-colors hover:border-signal hover:text-signal"
            >
              {copied ? "✓ Link copied" : "Copy scenario link"}
            </button>
            <span role="status" aria-live="polite" className="font-body text-xs text-ink-soft">{liveNote}</span>
          </div>
          <button
            onClick={refreshPrices}
            disabled={refreshing}
            aria-busy={refreshing}
            className="flex items-center gap-2 rounded-full bg-signal px-5 py-2 font-mono text-xs uppercase tracking-[0.14em] text-paper transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {refreshing && <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-paper border-t-transparent" />}
            {refreshing ? "Checking…" : "↻ Refresh prices"}
          </button>
        </div>
      </header>

      {/* Editable inputs */}
      <section className="mt-12 rounded-lg border border-rule bg-ink/[0.015] p-6 md:p-8">
        <p className="telemetry mb-6">Your workload — tap any field to edit</p>
        <div className="grid gap-8 md:grid-cols-3">
          <Field label="Input tokens / request" value={inTok} onChange={setInTok} hint="prompt + context + retrieved docs" />
          <Field label="Output tokens / request" value={outTok} onChange={setOutTok} hint="the model's reply" />
          <div className="flex flex-col gap-2">
            <Field label={`Requests / ${period}`} value={reqs} onChange={setReqs} hint="total across all users" />
            <div className="inline-flex self-start rounded-full border border-rule p-1">
              {(["day", "week", "month"] as Period[]).map((pd) => (
                <button
                  key={pd}
                  onClick={() => setPeriod(pd)}
                  className={`rounded-full px-3 py-1 font-mono text-[0.68rem] uppercase tracking-[0.12em] transition-colors ${
                    period === pd ? "bg-signal text-paper" : "text-ink-soft hover:text-signal"
                  }`}
                >
                  {pd}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <Slider label="Input served from cache" value={cached} onChange={setCached} max={100} suffix="%" />
          <Slider label="Caveman output compression" value={caveman} onChange={setCaveman} max={75} suffix="%" />
        </div>
      </section>

      <section className="mt-10 border-t border-rule pt-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="telemetry">Cheapest for this workload</div>
            <div className="mt-2 font-display text-3xl font-light text-ink">
              {cheapest?.name} — <span className="text-signal">{money(cheapest?.perPeriod ?? 0)}/{period}</span>
            </div>
          </div>
          {savings > 0 && (
            <div className="md:text-right">
              <div className="telemetry">vs {priciest?.name}</div>
              <div className="mt-2 font-body text-lg text-ink">
                Save <span className="text-signal">{money(savings)}/{period}</span> ({savingsPct}%) · {money(savings * PERIOD_PER_YEAR[period])}/yr
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[660px] border-collapse text-left">
          <thead>
            <tr className="border-b border-ink/20">
              {["Model", "Provider", "$/1M in", "$/1M out", "$/request", `$/${period}`, "$/year"].map((h) => (
                <th key={h} scope="col" className="telemetry py-3 pr-4 font-normal">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id} className={`border-b border-rule ${i === 0 ? "bg-signal/5" : ""}`}>
                <td className="py-3 pr-4 font-body text-ink">
                  {i === 0 && <span className="mr-2 text-signal">◆</span>}
                  {r.name}
                  {r.isLive && <span className="ml-2 align-middle text-[0.6rem] uppercase tracking-widest text-signal">live</span>}
                </td>
                <td className="py-3 pr-4 font-mono text-sm text-ink-soft">{r.provider}</td>
                <td className="py-3 pr-4 font-mono text-sm text-ink-soft">${r.input}</td>
                <td className="py-3 pr-4 font-mono text-sm text-ink-soft">${r.output}</td>
                <td className="py-3 pr-4 font-mono text-sm text-ink-soft">{money(r.perReq)}</td>
                <td className={`py-3 pr-4 font-mono text-sm ${i === 0 ? "text-signal" : "text-ink"}`}>{money(r.perPeriod)}</td>
                <td className="py-3 pr-4 font-mono text-sm text-ink-soft">{money(r.annual)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-12 space-y-3 border-t border-rule pt-8 font-body text-sm leading-relaxed text-ink-soft">
        <p>
          <span className="telemetry">method</span>{" "}
          Per-request cost = input tokens × input price + output tokens × output price. Cached input is
          billed at ~{CACHE_READ_MULTIPLIER * 100}% of input price. Caveman compression reduces{" "}
          <em>output</em> tokens ~40–65% for chat, with the same underlying reasoning.
        </p>
        <p>
          <span className="telemetry">prices</span> Built-in prices are as of {PRICES_UPDATED}. <strong>Refresh
          prices</strong> pulls live values from OpenRouter&rsquo;s public API on demand.
        </p>
        <p>
          <span className="telemetry">fine print</span> Some rates are introductory or promotional (e.g. Sonnet 5&rsquo;s
          intro $2/$10; Claude Fable 5&rsquo;s extended-usage allowance through 7 Jul 2026), and enterprise /
          committed-use pricing differs. This calculator models standard API list prices — always verify for your own account.
        </p>
      </section>

      <footer className="mt-12 border-t border-rule pt-6">
        <p className="telemetry">Built by Saurabh Manwani · Principal PM who builds AI products</p>
      </footer>
    </main>
  );
}
