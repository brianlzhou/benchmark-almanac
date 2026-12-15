import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function mapAicaModel(raw: string): string {
  const s = raw.trim();
  if (/^ChatGPT-4o$/i.test(s)) return guardSnapshot('GPT-4o');
  if (/^ChatGPT-4o-mini$/i.test(s)) return 'GPT-4o-mini';
  if (/^Qwen2\.5VL-7B$/i.test(s)) return 'Qwen2.5-VL-7B-Instruct';
  if (/^Qwen2\.5VL-3B$/i.test(s)) return 'Qwen2.5-VL-3B-Instruct';
  if (/^Qwen2VL-7B$/i.test(s)) return 'Qwen2-VL-7B-Instruct';
  if (/^Qwen2VL-2B$/i.test(s)) return 'Qwen2-VL-2B-Instruct';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'aica-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.05900',
  feed: 'https://arxiv.org/html/2604.05900',
  terms: 'Table 9 from the AICA-Bench paper (arXiv:2604.05900, CC BY 4.0).',
  headline: 'Overall average score (%) across Emotion Understanding (EU), Emotion Reasoning (ER), and Emotion-guided Content Generation (EGCG) for all 23 evaluated VLMs.',
  parts: {
    euAvg: 'Emotion Understanding (EU Avg)',
    erAvg: 'Emotion Reasoning (ER Avg)',
    egAvg: 'Emotion-guided Generation (EG Avg)',
  },
  stats: {
    euBasic: { name: 'EU Basic Prompt', unit: '%', better: 'higher' },
    euCot: { name: 'EU Chain-of-Thought', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.05900');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+9\b/i.test(x.caption) && /Performance comparison on AICA-Bench tasks/i.test(x.caption));
    if (!t) throw new Error('AICA-Bench Table 9 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^(?:Closed-source|Open-source)\s+Models$/i.test(name) || isRefRow(name)) continue;
      const euBasic = firstNum(r[1]);
      const euCot = firstNum(r[2]);
      const euAvg = firstNum(r[3]);
      const erAvg = firstNum(r[4]);
      const egAvg = firstNum(r[5]);
      const overall = firstNum(r[6]);
      if (overall === undefined) continue;
      rows.push({
        model: mapAicaModel(name),
        score: overall,
        metrics: {
          ...(euAvg !== undefined ? { euAvg } : {}),
          ...(erAvg !== undefined ? { erAvg } : {}),
          ...(egAvg !== undefined ? { egAvg } : {}),
          ...(euBasic !== undefined ? { euBasic } : {}),
          ...(euCot !== undefined ? { euCot } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
