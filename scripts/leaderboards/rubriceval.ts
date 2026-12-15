import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.25133';

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (s === 'Qwen3-235B-A22B-2507') return 'Qwen3-235B-A22B-2507 (variant unspecified)';
  if (s === 'Deepseek-v3.2') return 'DeepSeek-V3.2';
  if (s === 'Deepseek-r1-0528') return 'DeepSeek-R1-0528';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'rubriceval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Main frontier LLM-judge evaluation results on RubricEval-Hard with Easy split scores where available (Table 2) in RubricEval (arXiv:2603.25133, CC BY 4.0).',
  headline: 'Overall Balanced Accuracy (%) of frontier LLM judges grading instruction-following rubrics on the RubricEval-Hard split (1,452 instances).',
  parts: {
    constrained: { name: 'Constrained', unit: '%', better: 'higher', note: 'Balanced Accuracy (%) on Constrained instruction rubrics in RubricEval-Hard (Table 2).' },
    compositional: { name: 'Compositional', unit: '%', better: 'higher', note: 'Balanced Accuracy (%) on Compositional instruction rubrics in RubricEval-Hard (Table 2).' },
    multiTurn: { name: 'Multi-Turn', unit: '%', better: 'higher', note: 'Balanced Accuracy (%) on Multi-Turn instruction rubrics in RubricEval-Hard (Table 2).' },
    system: { name: 'System', unit: '%', better: 'higher', note: 'Balanced Accuracy (%) on System instruction rubrics in RubricEval-Hard (Table 2).' },
    easyBacc: { name: 'RubricEval-Easy', unit: '%', better: 'higher', note: 'Overall Balanced Accuracy (%) on the RubricEval-Easy split where evaluated (Table 2).' },
  },
  stats: {
    macroF1: { name: 'Overall Macro-F1', unit: '%', better: 'higher', note: 'Overall Macro-F1 (%) across all four instruction categories on RubricEval-Hard (Table 2).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t2 = findTable(html, /Table\s+2\s*:.*Main results on RubricEval/i);

    const easyMap = new Map<string, number>();
    const entries: LeaderboardRow[] = [];
    let split = '';
    for (const r of t2.rows) {
      const c0 = cleanText(r[0] || '');
      if (/^RubricEval-Easy$/i.test(c0)) { split = 'easy'; continue; }
      if (/^RubricEval-Hard$/i.test(c0)) { split = 'hard'; continue; }
      if (!split || r.length < 11 || !c0 || /^Model$/i.test(c0)) continue;
      const bacc = num(r[9]);
      if (bacc == null) continue;
      const model = normModel(c0);
      if (split === 'easy') {
        easyMap.set(model, bacc);
        continue;
      }
      const metrics: Record<string, number> = {};
      const con = num(r[1]); if (con != null) metrics.constrained = con;
      const comp = num(r[3]); if (comp != null) metrics.compositional = comp;
      const mt = num(r[5]); if (mt != null) metrics.multiTurn = mt;
      const sys = num(r[7]); if (sys != null) metrics.system = sys;
      const mf1 = num(r[10]); if (mf1 != null) metrics.macroF1 = mf1;
      const easy = easyMap.get(model); if (easy != null) metrics.easyBacc = easy;
      entries.push({ model, score: bacc, metrics });
    }
    return entries;
  },
};

export default board;
