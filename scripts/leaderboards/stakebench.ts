import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.26074';

const MODEL_MAP: Record<string, string> = {
  'claude-haiku-4.5': 'Claude Haiku 4.5',
  'qwen3-30b': 'Qwen3-30B-A3B',
  'gemma2-9b': 'Gemma 2 9B',
  'deepseek-r1-8b': 'DeepSeek-R1-Distill-Llama-8B',
  'mistral-7b': 'Mistral-7B-Instruct-v0.3',
  'llama-3.2-3b': 'Llama-3.2-3B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'stakebench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 3 cross-task aggregate score (Agg %, scaled from [0, 1]) across four prediction-market commitment tasks (G1 position detection, G2 revealed side, G3 post-comment action, and G4 aggregate odds movement).',
  parts: {
    g1Acc: { name: 'G1 Position Acc', unit: '%', better: 'higher' },
    g2Da: { name: 'G2 Side Directional Acc', unit: '%', better: 'higher' },
    g3AccAct: { name: 'G3 Action Acc', unit: '%', better: 'higher' },
    g4Pla: { name: 'G4 Odds PLA', unit: '%', better: 'higher' },
  },
  stats: {
    g1F1: { name: 'G1 Position F1', unit: '%', better: 'higher' },
    g2AccStrict: { name: 'G2 Strict Acc', unit: '%', better: 'higher' },
    g2Cca: { name: 'G2 Commitment-Aware Acc', unit: '%', better: 'higher' },
    g3AccF: { name: 'G3 Flip Acc', unit: '%', better: 'higher' },
    g3AccD: { name: 'G3 Direction Acc', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /^Table\s*3\b/i.test(t.caption.trim()));
    if (!t3) throw new Error('stakebench: Table 3 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /open-weight\s+LLMs|Closed-source\s+LLMs/i.test(raw)) continue;
      const agg = firstNum(r[13]);
      if (agg === undefined) continue;

      const model = guardSnapshot(MODEL_MAP[raw.toLowerCase()] ?? raw);
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['g1Acc', 1], ['g1F1', 2], ['g2AccStrict', 3], ['g2Da', 4],
        ['g2Cca', 5], ['g3AccAct', 7], ['g3AccF', 8], ['g3AccD', 9], ['g4Pla', 10],
      ];
      for (const [k, ci] of cols) {
        const v = firstNum(r[ci]);
        if (v !== undefined) metrics[k] = round(v * 100, 2);
      }

      out.push({
        model,
        score: round(agg * 100, 2),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
