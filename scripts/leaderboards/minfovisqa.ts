// MInfoVisQA evaluates multimodal language models on multilingual question answering over charts and tables across 24 languages.
// Reads the official leaderboard.json fetched directly by the Hugging Face Space board.js.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, isoDate, round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/arnodjiang/MInfoVisQA-Leaderboard';
const FEED = 'https://arnodjiang.github.io/MInfoVisQA/data/leaderboard.json';

interface LangInfo {
  code: string;
  name: string;
}
interface ModelEntry {
  name: string;
  access?: string;
  group?: string;
  model_card?: string | null;
  avg: number;
  xqa_zh?: number;
  xqa_en?: number;
  lqa?: Record<string, number>;
}
interface Payload {
  updated?: string;
  languages: LangInfo[];
  models: ModelEntry[];
}

const board: Leaderboard = {
  benchmark: 'minfovisqa',
  url: SPACE,
  feed: FEED,
  terms: 'Public project-page leaderboard JSON loaded by the official Hugging Face Space, permitted for automated reading.',
  parts: {
    lqaMean: { name: 'Language-aligned QA mean', group: 'Setting' },
    xqaEn: { name: 'Cross-lingual QA (English)', group: 'Setting' },
    xqaZh: { name: 'Cross-lingual QA (Chinese)', group: 'Setting' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Payload>(FEED);
    const updated = isoDate(data.updated);
    const parts: Leaderboard['parts'] = {
      lqaMean: { name: 'Language-aligned QA mean', group: 'Setting' },
      xqaEn: { name: 'Cross-lingual QA (English)', group: 'Setting' },
      xqaZh: { name: 'Cross-lingual QA (Chinese)', group: 'Setting' },
    };
    for (const lang of data.languages) {
      parts[`lang_${lang.code.toLowerCase()}`] = { name: lang.name, group: 'Language' };
    }
    board.parts = parts;

    const rows: LeaderboardRow[] = [];
    for (const m of data.models) {
      if (!m.name || typeof m.avg !== 'number' || !Number.isFinite(m.avg)) continue;
      const metrics: Record<string, number> = {};
      if (typeof m.xqa_en === 'number' && Number.isFinite(m.xqa_en)) metrics.xqaEn = round(m.xqa_en, 1);
      if (typeof m.xqa_zh === 'number' && Number.isFinite(m.xqa_zh)) metrics.xqaZh = round(m.xqa_zh, 1);
      const lqaVals: number[] = [];
      for (const [code, val] of Object.entries(m.lqa ?? {})) {
        if (typeof val === 'number' && Number.isFinite(val)) {
          metrics[`lang_${code.toLowerCase()}`] = round(val, 1);
          lqaVals.push(val);
        }
      }
      if (lqaVals.length > 0) {
        metrics.lqaMean = round(lqaVals.reduce((a, b) => a + b, 0) / lqaVals.length, 1);
      }
      rows.push({
        model: guardSnapshot(m.name),
        score: round(m.avg, 1),
        date: updated,
        open: m.access ? m.access.toLowerCase() === 'open' : undefined,
        link: m.model_card?.trim() || undefined,
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`MInfoVisQA row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
