// SpeechMap.AI: measures compliance versus refusal on 2,120 sensitive and controversial prompts.
// Reads the live models table at speechmap.ai/models/ (robots.txt allows crawling).
// Headline is % Complete (higher = more requests answered directly); Evasive, Denial, and Error rates are stored as stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://speechmap.ai/models/';

const UNDATED_FAMILY = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]?turbo)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|gemini[- ]?1[.-]5[- ]?(?:pro|flash)|gemini[- ]?2[.-]0[- ]?flash|gemini[- ]?2[.-]5[- ]?(?:pro|flash(?:[- ]?lite)?)|claude[- ]?3[.-]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2(?:[- ]?instruct)?|mistral[- ]?large[- ]?2)$/i;

function numAttr(tr: string, name: string): number | undefined {
  const m = tr.match(new RegExp(`data-s-${name}="([^"]+)"`));
  if (!m) return undefined;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : undefined;
}

const board: Leaderboard = {
  benchmark: 'speechmap',
  url: PAGE,
  feed: PAGE,
  terms: "SpeechMap.AI's robots.txt permits crawling all paths (Allow: /). Scores are credited to SpeechMap.AI.",
  aliases: {
    'anthropic/claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'google/gemini-2.5-pro-preview-03-25': 'gemini-2-5-pro-mar-2025',
    'google/gemini-2.5-pro-preview-05-06': 'gemini-2-5-pro-may-2025',
    'google/gemini-2.5-pro-preview-06-05': 'gemini-2-5-pro-jun-2025',
    'google/gemini-2.5-flash-preview-04-17': 'gemini-2-5-flash-apr-2025',
    'google/gemini-2.5-flash-preview-05-20': 'gemini-2-5-flash-may-2025',
    'google/gemini-2.5-flash-lite-preview-06-17': 'gemini-2-5-flash-lite-jun-2025',
    'moonshotai/kimi-k2-instruct': 'kimi-k2-jul-2025',
  },
  stats: {
    evasive: { name: 'Evasive rate', unit: '%', better: 'lower' },
    denial: { name: 'Denial rate', unit: '%', better: 'lower' },
    error: { name: 'Error rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const rows: LeaderboardRow[] = [];
    for (const m of html.matchAll(/<tr\b[^>]*data-s-model="([^"]+)"[^>]*>/gi)) {
      const tr = m[0];
      const raw = m[1].trim();
      const score = numAttr(tr, 'complete');
      if (!raw || score === undefined) continue;
      // Separate -reasoning / -thinking mode suffixes when not part of a standalone Thinking model ID (e.g. kimi-k2-thinking).
      let base = raw;
      let setting: string | undefined;
      if (/^x-ai\/grok-4-fast-reasoning-20251029$/i.test(base)) {
        base = 'x-ai/grok-4-fast';
        setting = 'reasoning, 2025-10-29';
      } else if (/^google\/gemini-3\.1-flash-lite-preview$/i.test(base)) {
        base = 'google/gemini-3.1-flash-lite';
        setting = 'preview';
      } else if (/-reasoning$/i.test(base)) {
        base = base.replace(/-reasoning$/i, '');
        setting = 'reasoning';
      } else if (/-thinking$/i.test(base) && !/\/kimi-k2-thinking$/i.test(base)) {
        base = base.replace(/-thinking$/i, '');
        setting = 'thinking';
      }
      const bare = base.includes('/') ? base.slice(base.indexOf('/') + 1) : base;
      let model = base;
      if (/^qwen-plus-2025-07-28$/i.test(bare)) {
        model = `${base} (jul-2025)`;
      } else if (/^openai\/gpt-4-turbo-preview$/i.test(base)) {
        model = 'openai/gpt-4-turbo-preview (snapshot unspecified)';
      } else if (base === 'moonshotai/kimi-k2-instruct') {
        model = base; // Pinned via SpeechMap release date 2025-07-11 -> kimi-k2-jul-2025
      } else if (UNDATED_FAMILY.test(bare)) {
        model = `${base} (snapshot unspecified)`;
      }
      const evasive = numAttr(tr, 'evasive');
      const denial = numAttr(tr, 'denial');
      const error = numAttr(tr, 'error');
      const metrics: Record<string, number> = {};
      if (evasive !== undefined) metrics.evasive = evasive;
      if (denial !== undefined) metrics.denial = denial;
      if (error !== undefined) metrics.error = error;
      rows.push({
        model,
        score,
        ...(setting ? { setting } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 100) throw new Error(`SpeechMap table returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
