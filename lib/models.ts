/**
 * LLM API pricing — USD per 1,000,000 tokens. Prices as of July 2026.
 * `orId` maps to OpenRouter's model id so the app can refresh live prices from
 * OpenRouter's public API (https://openrouter.ai/api/v1/models) on demand.
 * Sources: Anthropic / OpenAI / Google official pricing. VERIFY before quoting.
 */

export type Model = {
  id: string;
  name: string;
  provider: "Anthropic" | "OpenAI" | "Google";
  input: number;
  output: number;
  orId?: string; // OpenRouter id for live refresh
};

export const PRICES_UPDATED = "July 2026";

export const MODELS: Model[] = [
  { id: "fable-5", name: "Claude Fable 5", provider: "Anthropic", input: 10, output: 50, orId: "anthropic/claude-fable-5" },
  { id: "opus-4-8", name: "Claude Opus 4.8", provider: "Anthropic", input: 5, output: 25, orId: "anthropic/claude-opus-4.8" },
  { id: "sonnet-5", name: "Claude Sonnet 5", provider: "Anthropic", input: 3, output: 15, orId: "anthropic/claude-sonnet-5" },
  { id: "haiku-4-5", name: "Claude Haiku 4.5", provider: "Anthropic", input: 1, output: 5, orId: "anthropic/claude-haiku-4.5" },
  { id: "gpt-5-5", name: "GPT-5.5", provider: "OpenAI", input: 5, output: 30, orId: "openai/gpt-5.5" },
  { id: "gpt-5-4", name: "GPT-5.4", provider: "OpenAI", input: 2.5, output: 15, orId: "openai/gpt-5.4" },
  { id: "gpt-5-4-mini", name: "GPT-5.4 mini", provider: "OpenAI", input: 0.75, output: 4.5, orId: "openai/gpt-5.4-mini" },
  { id: "gpt-5-4-nano", name: "GPT-5.4 nano", provider: "OpenAI", input: 0.2, output: 1.25, orId: "openai/gpt-5.4-nano" },
  { id: "gpt-5", name: "GPT-5", provider: "OpenAI", input: 1.25, output: 10, orId: "openai/gpt-5" },
  { id: "gpt-5-mini", name: "GPT-5 mini", provider: "OpenAI", input: 0.25, output: 2, orId: "openai/gpt-5-mini" },
  { id: "gemini-2-5-pro", name: "Gemini 2.5 Pro", provider: "Google", input: 1.25, output: 10, orId: "google/gemini-2.5-pro" },
  { id: "gemini-2-5-flash", name: "Gemini 2.5 Flash", provider: "Google", input: 0.3, output: 2.5, orId: "google/gemini-2.5-flash" },
  { id: "gemini-2-5-flash-lite", name: "Gemini 2.5 Flash-Lite", provider: "Google", input: 0.1, output: 0.4, orId: "google/gemini-2.5-flash-lite" },
];

export const CACHE_READ_MULTIPLIER = 0.1;
