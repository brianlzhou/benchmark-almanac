import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.08723';

// Section 2 & Table 3 identify "GLM 4" in Table 4 as GLM-4-Voice (Zeng et al., 2024).
const MODEL_MAP: Record<string, string> = {
  'GLM 4': 'GLM-4-Voice',
  'Gemini': 'Gemini (model unspecified)',
};

export default {
  benchmark: 'paras2sbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ParaS2SBench (arXiv:${ARXIV}) HTML Table 4, licensed under CC BY 4.0.`,
  headline: 'Overall ParaS2SBench paralinguistic dialogue score (1 to 5 scale) from Table 4, with synthetic cue and real-speech subset scores in parts.',
  parts: {
    synthetic: { name: 'Synthetic Average', group: 'Split' },
    real: { name: 'Real Speech Average', group: 'Split' },
    age: { name: 'Age', group: 'Synthetic Cue' },
    emotion: { name: 'Emotion', group: 'Synthetic Cue' },
    gender: { name: 'Gender', group: 'Synthetic Cue' },
    sarcasm: { name: 'Sarcasm', group: 'Synthetic Cue' },
    iemocap: { name: 'IEMOCAP', group: 'Real Dataset' },
    meld: { name: 'MELD', group: 'Real Dataset' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 4:/i.test(x.caption) && /ParaS2SBench/i.test(x.caption));
    if (!t) throw new Error('paras2sbench: Table 4 not found');

    let section = '';
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      if (/^(?:Baseline|Closed Source|Open Source|Ours|Topline)$/i.test(raw)) {
        section = raw.toLowerCase();
        continue;
      }
      if (section === 'topline' || isRefRow(raw)) continue;
      const avg = firstNum(r[9]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['age', 1], ['emotion', 2], ['gender', 3], ['sarcasm', 4],
        ['synthetic', 5], ['iemocap', 6], ['meld', 7], ['real', 8],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 3);
      }
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(avg, 3),
        ...(section === 'open source' || section === 'closed source' ? { open: section === 'open source' } : {}),
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`paras2sbench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
