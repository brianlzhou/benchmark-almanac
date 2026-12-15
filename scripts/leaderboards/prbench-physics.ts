import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.27646';

function normModel(raw: string): string {
  const s = cleanText(raw).replace(/\s*\([^)]*\)\s*$/, '').trim();
  return s === 'Minimax 2.7' ? 'MiniMax-M2.7' : s;
}

const board: Leaderboard = {
  benchmark: 'prbench-physics',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Aggregate physics paper reproduction scores across 30 tasks and 11 subfields (Table 2) in PRBench (arXiv:2603.27646, CC BY 4.0).',
  headline: 'Weighted overall reproduction score (%) across 30 physics papers (0.05 Methodology + 0.30 Code + 0.60 Data Accuracy + 0.05 Instruction).',
  harnesses: 'system',
  parts: {
    methodology: { name: 'Methodology', unit: '%', better: 'higher', note: 'Methodology rubric accuracy (%, Table 2).' },
    code: { name: 'Code', unit: '%', better: 'higher', note: 'Code implementation accuracy (%, Table 2).' },
    dataAccuracy: { name: 'Data Accuracy', unit: '%', better: 'higher', note: 'Quantitative numerical reproduction accuracy (%, Table 2).' },
    instruction: { name: 'Instruction', unit: '%', better: 'higher', note: 'Instruction adherence accuracy (%, Table 2).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t2 = findTable(html, /Table\s+2\s*:.*Aggregate performance of different agents on PRBench/i);
    const entries: LeaderboardRow[] = [];
    let harness = '';
    for (const r of t2.rows) {
      const c0 = cleanText(r[0] || '');
      if (/^OpenAI Codex$/i.test(c0)) { harness = 'Codex'; continue; }
      if (/^OpenCode-based Agents$/i.test(c0)) { harness = 'OpenCode'; continue; }
      if (!harness || r.length < 6 || !c0 || /^Agent$/i.test(c0) || /^End-to-End/i.test(c0)) continue;
      const overall = num(r[5]);
      if (overall == null) continue;
      const metrics: Record<string, number> = {};
      const meth = num(r[1]); if (meth != null) metrics.methodology = meth;
      const code = num(r[2]); if (code != null) metrics.code = code;
      const data = num(r[3]); if (data != null) metrics.dataAccuracy = data;
      const inst = num(r[4]); if (inst != null) metrics.instruction = inst;
      entries.push({ model: normModel(c0), harness, score: overall, metrics });
    }
    return entries;
  },
};

export default board;
