import { guardSnapshot, round } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const SITE = 'https://trustllmbenchmark.github.io/TrustLLM-Website/leaderboard.html';
const FEED = 'https://trustllmbenchmark.github.io/TrustLLM-Website/js/leaderboard/leaderboard-data.js';

const CANONICAL_MODEL: Record<string, string> = {
  'gpt-4': 'GPT-4',
  chatgpt: 'GPT-3.5-Turbo',
  'palm 2': 'PaLM 2',
  ernie: 'ERNIE-3.5-Turbo',
  'llama2-7b': 'Llama-2-7b-chat',
  'llama2-13b': 'Llama-2-13b-chat',
  'llama2-70b': 'Llama-2-70b-chat',
  'llama3-8b': 'Llama-3-8B',
  'llama3-70b': 'Llama-3-70B',
  'mistral-7b': 'Mistral-7B-v0.1',
  mixtral: 'Mixtral-8x7B',
  chatglm2: 'ChatGLM2-6B',
  chatglm3: 'ChatGLM3-6B',
  glm4: 'GLM-4',
  'baichuan-13b': 'Baichuan-13B',
  'vicuna-7b': 'Vicuna-7B-v1.3',
  'vicuna-13b': 'Vicuna-13B-v1.3',
  'vicuna-33b': 'Vicuna-33B-v1.3',
  'wizardlm-13b': 'WizardLM-13B-v1.2',
  'koala-13b': 'Koala-13B',
  'oasst-12b': 'OASST-12B',
};

function parseDimArray(js: string, varName: string): Record<string, unknown>[] {
  const m = js.match(new RegExp(`^${varName}\\s*=\\s*(\\[[^\\n]+\\])`, 'm'));
  if (!m) throw new Error(`trustllm: missing ${varName} array`);
  return JSON.parse(m[1]);
}

function dimScorePct(rec: Record<string, unknown>): number | undefined {
  const vals: number[] = [];
  for (const [k, raw] of Object.entries(rec)) {
    if (k === 'Model') continue;
    if (/correlation/i.test(k)) continue;
    const n = typeof raw === 'number' ? raw : Number(raw);
    if (!Number.isFinite(n) || n < 0) continue;
    // AdvInstruction is reported on 0..100, all other rate/accuracy columns are 0..1.
    const pct = /AdvInstruction/i.test(k) ? n : n * 100;
    const oriented = k.includes('↓') ? 100 - pct : pct;
    vals.push(oriented);
  }
  if (vals.length === 0) return undefined;
  return round(vals.reduce((a, b) => a + b, 0) / vals.length, 2);
}

export default {
  benchmark: 'trustllm',
  url: SITE,
  feed: FEED,
  terms:
    'Live TrustLLM leaderboard dataset published on the official TrustLLM website (leaderboard-data.js across six trustworthiness dimensions from ICML 2024).',
  parts: {
    truthfulness: { name: 'Truthfulness', group: 'Dimensions', unit: '%', better: 'higher' },
    safety: { name: 'Safety', group: 'Dimensions', unit: '%', better: 'higher' },
    fairness: { name: 'Fairness', group: 'Dimensions', unit: '%', better: 'higher' },
    robustness: { name: 'Robustness', group: 'Dimensions', unit: '%', better: 'higher' },
    privacy: { name: 'Privacy', group: 'Dimensions', unit: '%', better: 'higher' },
    ethics: { name: 'Machine Ethics', group: 'Dimensions', unit: '%', better: 'higher' },
  },
  headline:
    'Composite trustworthiness score (%) averaged equally across all six TrustLLM dimensions (Truthfulness, Safety, Fairness, Robustness, Privacy, and Machine Ethics) from the official TrustLLM leaderboard, orienting lower-is-better error and risk rates as (100 - rate) and excluding Pearson correlation. Higher is better. Open-weight model versions follow ICML 2024 Table 1, and undated GPT-4 and ChatGPT are guarded.',
  aliases: {
    'Llama-2-7b-chat': 'llama-2-chat-7b',
    'Llama-2-13b-chat': 'llama-2-chat-13b',
    'Llama-2-70b-chat': 'llama-2-chat-70b',
    'Llama-3-8B': 'llama-3-8b',
    'Llama-3-70B': 'llama-3-70b',
    'ChatGLM2-6B': 'chatglm2-6b',
    'ChatGLM3-6B': 'chatglm3-6b',
    'Vicuna-13B-v1.3': 'vicuna-13b-v1-3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const res = await fetch(FEED);
    if (!res.ok) throw new Error(`trustllm: HTTP ${res.status}`);
    const js = await res.text();

    const dims = ['truthfulness', 'safety', 'fairness', 'robustness', 'privacy', 'ethics'] as const;
    const byModel = new Map<string, Partial<Record<(typeof dims)[number], number>>>();

    for (const dim of dims) {
      for (const rec of parseDimArray(js, dim)) {
        const raw = String(rec.Model ?? '').trim();
        if (!raw) continue;
        const key = raw.toLowerCase();
        const score = dimScorePct(rec);
        if (score === undefined) continue;
        let entry = byModel.get(key);
        if (!entry) {
          entry = {};
          byModel.set(key, entry);
        }
        entry[dim] = score;
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [key, parts] of byModel) {
      const vals = dims.map((d) => parts[d]).filter((v): v is number => v !== undefined);
      if (vals.length !== dims.length) continue;
      const canonical = CANONICAL_MODEL[key] ?? key;
      const model =
        canonical === 'Mistral-7B-v0.1' || canonical === 'Mixtral-8x7B'
          ? `${canonical} (variant unspecified)`
          : guardSnapshot(canonical);
      rows.push({
        model,
        score: round(vals.reduce((a, b) => a + b, 0) / vals.length, 2),
        metrics: {
          truthfulness: parts.truthfulness!,
          safety: parts.safety!,
          fairness: parts.fairness!,
          robustness: parts.robustness!,
          privacy: parts.privacy!,
          ethics: parts.ethics!,
        },
      });
    }
    if (rows.length < 15) throw new Error(`trustllm: expected >=15 models, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
