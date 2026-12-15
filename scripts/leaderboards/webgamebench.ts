import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, isRefRow, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.17637';

function mapConfig(raw: string): { model: string; setting?: string } {
  const s = raw.trim().toLowerCase();
  if (s === 'opus-4-7') return { model: 'Claude Opus 4.7' };
  if (s === 'opus-4-6') return { model: 'Claude Opus 4.6' };
  if (s === 'sonnet-4-5') return { model: 'Claude Sonnet 4.5' };
  if (s === 'gpt-5-5') return { model: 'GPT-5.5' };
  if (s === 'gemini-3.1-pro') return { model: 'Gemini 3.1 Pro' };
  if (s === 'deepseek-v4-flash-thinking') return { model: 'DeepSeek-V4-Flash', setting: 'thinking' };
  if (s === 'deepseek-v4-flash-nothinking') return { model: 'DeepSeek-V4-Flash', setting: 'no-thinking' };
  if (s === 'deepseek-v4-pro-thinking') return { model: 'DeepSeek-V4-Pro', setting: 'thinking' };
  if (s === 'deepseek-v4-pro-nothinking') return { model: 'DeepSeek-V4-Pro', setting: 'no-thinking' };
  if (s === 'hy3-xhigh') return { model: 'Hunyuan3', setting: 'xhigh' };
  return { model: raw.trim() };
}

function fracPct(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const m = raw.match(/(\d+)\s*\/\s*(\d+)/);
  if (!m) return undefined;
  const num = Number(m[1]);
  const den = Number(m[2]);
  if (!den) return undefined;
  return round((num / den) * 100, 2);
}

const board: Leaderboard = {
  benchmark: 'webgamebench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 1 browser-playable game Usable rate (%) across 111 WebGameBench tasks spanning D1 through D4 difficulty tiers, paired with Excellent rate and valid evaluation coverage.',
  parts: {
    d1: { name: 'Difficulty D1 Usable', unit: '%', better: 'higher' },
    d2: { name: 'Difficulty D2 Usable', unit: '%', better: 'higher' },
    d3: { name: 'Difficulty D3 Usable', unit: '%', better: 'higher' },
    d4: { name: 'Difficulty D4 Usable', unit: '%', better: 'higher' },
  },
  stats: {
    excellentRate: { name: 'Excellent Rate', unit: '%', better: 'higher' },
    coverage: { name: 'Valid Coverage', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /^Table\s*1\b/i.test(t.caption.trim()));
    if (!t1) throw new Error('webgamebench: Table 1 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[3]);
      if (score === undefined) continue;

      const { model, setting } = mapConfig(raw);
      const metrics: Record<string, number> = {};
      const cov = firstNum(r[1]);
      const exc = firstNum(r[2]);
      const d1 = fracPct(r[4]);
      const d2 = fracPct(r[5]);
      const d3 = fracPct(r[6]);
      const d4 = fracPct(r[7]);
      if (cov !== undefined) metrics.coverage = cov;
      if (exc !== undefined) metrics.excellentRate = exc;
      if (d1 !== undefined) metrics.d1 = d1;
      if (d2 !== undefined) metrics.d2 = d2;
      if (d3 !== undefined) metrics.d3 = d3;
      if (d4 !== undefined) metrics.d4 = d4;

      out.push({
        model,
        ...(setting ? { setting } : {}),
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
