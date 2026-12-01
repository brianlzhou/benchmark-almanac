// LogicVista on OpenCompass Open LMM Reasoning Leaderboard. Reads the published MathLB.json backing
// the Space (Overall accuracy % plus five reasoning skill subscores, model size, and release date).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

interface MathLbEntry {
  META?: {
    Method?: [string, string?];
    Parameters?: string | number | null;
    Time?: string | null;
  };
  LogicVista?: {
    Overall?: number | null;
    inductive?: number | null;
    deductive?: number | null;
    numerical?: number | null;
    spatial?: number | null;
    mechanical?: number | null;
  };
}

const URL = 'https://huggingface.co/spaces/opencompass/Open_LMM_Reasoning_Leaderboard';
const FEED = 'http://opencompass.openxlab.space/assets/MathLB.json';

function parseParams(raw: string | number | null | undefined): number | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw;
  if (typeof raw !== 'string') return undefined;
  const m = raw.trim().match(/^(\d+(?:\.\d+)?)\s*([BM])$/i);
  if (!m) return undefined;
  const val = Number(m[1]);
  if (!Number.isFinite(val) || val <= 0) return undefined;
  return m[2].toUpperCase() === 'M' ? val / 1000 : val;
}

function parseDate(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const m = raw.trim().match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (!m) return undefined;
  return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}

const board: Leaderboard = {
  benchmark: 'logicvista',
  host: 'OpenCompass',
  url: URL,
  feed: `${FEED} (LogicVista)`,
  terms: 'OpenCompass publishes this public JSON leaderboard feed for its Open LMM Reasoning Leaderboard. The almanac credits and links OpenCompass.',
  headline: 'Overall LogicVista accuracy (%) from the OpenCompass Open LMM Reasoning Leaderboard.',
  aliases: {
    'GPT-4o (1120, detail-high)': 'gpt-4o-nov-2024',
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
  },
  parts: {
    inductive: 'Inductive',
    deductive: 'Deductive',
    numerical: 'Numerical',
    spatial: 'Spatial',
    mechanical: 'Mechanical',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const payload = await fetchJson<{ results?: Record<string, MathLbEntry> }>(FEED);
    if (!payload.results || typeof payload.results !== 'object') throw new Error('OpenCompass MathLB.json missing results');

    const rows: LeaderboardRow[] = [];
    for (const [key, entry] of Object.entries(payload.results)) {
      const lv = entry.LogicVista;
      if (!lv || typeof lv.Overall !== 'number' || !Number.isFinite(lv.Overall)) continue;
      const model = (entry.META?.Method?.[0] ?? key).trim();
      if (!model) continue;
      const link = entry.META?.Method?.[1];
      const params = parseParams(entry.META?.Parameters);
      const date = parseDate(entry.META?.Time);
      const metrics: Record<string, number> = {};
      for (const k of ['inductive', 'deductive', 'numerical', 'spatial', 'mechanical'] as const) {
        const v = lv[k];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[k] = v;
      }
      rows.push({
        model,
        score: lv.Overall,
        ...(link && /^https?:\/\/\S+$/.test(link) ? { link } : {}),
        ...(params !== undefined ? { params } : {}),
        ...(date ? { date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 40) throw new Error(`Expected at least 40 LogicVista rows in MathLB.json, got ${rows.length}`);
    return rows;
  },
};
export default board;
