import { NextRequest, NextResponse } from "next/server";
import { MODELS } from "@/lib/models";

// On-demand price refresh from OpenRouter's public models API (no auth).
// Returns { updated: { ourModelId: {input,output} } } in $/1M tokens.
export const dynamic = "force-dynamic";

const round = (n: number) => Math.round(n * 100) / 100;

// Short server-side cache so repeated refreshes don't hammer / proxy-abuse OpenRouter.
let CACHE: { at: number; body: unknown } | null = null;
const TTL = 10 * 60_000;

// Lightweight per-IP rate limit — defence-in-depth on top of the cache. In-memory
// (per serverless instance); use a KV-backed limiter if this ever needs to be
// strict across instances.
const RL = new Map<string, { count: number; reset: number }>();
const RL_LIMIT = 30;
const RL_WINDOW = 60_000;
function rateLimited(ip: string) {
  const now = Date.now();
  if (RL.size > 5000) RL.clear();
  const e = RL.get(ip);
  if (!e || now > e.reset) {
    RL.set(ip, { count: 1, reset: now + RL_WINDOW });
    return false;
  }
  e.count++;
  return e.count > RL_LIMIT;
}

// Let a CDN serve the successful body so refresh traffic doesn't all reach origin.
const OK_HEADERS = { "Cache-Control": "public, max-age=0, s-maxage=600, stale-while-revalidate=600" };

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
  if (rateLimited(ip)) {
    return NextResponse.json({ ok: false, error: "Too many requests — please slow down." }, { status: 429 });
  }
  if (CACHE && Date.now() - CACHE.at < TTL) {
    return NextResponse.json(CACHE.body, { headers: OK_HEADERS });
  }
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch("https://openrouter.ai/api/v1/models", { cache: "no-store", signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`openrouter ${res.status}`);
    const json = await res.json();
    const byId: Record<string, { pricing?: { prompt?: string; completion?: string } }> = {};
    for (const m of json?.data ?? []) byId[m.id] = m;

    const updated: Record<string, { input: number; output: number }> = {};
    for (const m of MODELS) {
      if (!m.orId) continue;
      const p = byId[m.orId]?.pricing;
      if (p?.prompt != null && p?.completion != null) {
        const input = parseFloat(p.prompt) * 1e6;
        const output = parseFloat(p.completion) * 1e6;
        if (Number.isFinite(input) && Number.isFinite(output) && output > 0) {
          updated[m.id] = { input: round(input), output: round(output) };
        }
      }
    }
    const body = {
      ok: true,
      source: "OpenRouter",
      matched: Object.keys(updated).length,
      total: MODELS.length,
      updated,
    };
    CACHE = { at: Date.now(), body };
    return NextResponse.json(body, { headers: OK_HEADERS });
  } catch (e) {
    // Log detail server-side; return a generic message so internals aren't exposed.
    console.error("[/api/prices] refresh failed:", e);
    return NextResponse.json(
      { ok: false, error: "Price source is unavailable right now — showing built-in prices." },
      { status: 502 },
    );
  }
}
