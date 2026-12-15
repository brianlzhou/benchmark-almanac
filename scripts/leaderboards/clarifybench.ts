import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2511.08798';

const HARNESS_MAP: Record<string, string> = {
  'SAGE-Agent (Ours)': 'SAGE-Agent',
  'SAGE-Agent (Ours) Heuristic-based': 'SAGE-Agent (Heuristic)',
};

export default {
  benchmark: 'clarifybench',
  static: 'paper',
  harnesses: 'system',
  reference: ['ReAct + ask_question()'],
  aliases: { 'Qwen2.5-14B-Instruct': 'qwen2-5-14b' },
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ClarifyBench (arXiv:${ARXIV}) HTML Table 3, licensed under CC BY-NC-SA 4.0.`,
  headline: 'ClarifyBench unweighted mean tool-call Coverage Rate (%) across Ambiguous, Explicit, and Infeasible query splits from Table 3, with split Coverage Rates in parts and mean Tool Match Rate, Parameter Match Rate, and clarifying question count in stats.',
  parts: {
    ambiguous: { name: 'Ambiguous', group: 'Query Split' },
    explicit: { name: 'Explicit', group: 'Query Split' },
    infeasible: { name: 'Infeasible', group: 'Query Split' },
  },
  stats: {
    tmr: { name: 'Mean Tool Match Rate', unit: '%', better: 'higher' },
    pmr: { name: 'Mean Parameter Match Rate', unit: '%', better: 'higher' },
    avgQuestions: { name: 'Mean Clarifying Questions', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /ClarifyBench/i.test(x.caption));
    if (!t) throw new Error('clarifybench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let curBase = '';
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const bm = raw.match(/^Base LLM:\s*(.+)$/i);
      if (bm) {
        curBase = bm[1].trim();
        continue;
      }
      if (!curBase || !raw) continue;
      const ambCov = firstNum(r[1]), expCov = firstNum(r[5]), infCov = firstNum(r[9]);
      if (ambCov === undefined || expCov === undefined || infCov === undefined) continue;
      const metrics: Record<string, number> = {
        ambiguous: round(ambCov, 2),
        explicit: round(expCov, 2),
        infeasible: round(infCov, 2),
      };
      const tmrs = [firstNum(r[2]), firstNum(r[6]), firstNum(r[10])].filter((x): x is number => x !== undefined);
      const pmrs = [firstNum(r[3]), firstNum(r[7]), firstNum(r[11])].filter((x): x is number => x !== undefined);
      const qs = [firstNum(r[4]), firstNum(r[8]), firstNum(r[12])].filter((x): x is number => x !== undefined);
      if (tmrs.length === 3) metrics.tmr = round((tmrs[0] + tmrs[1] + tmrs[2]) / 3, 2);
      if (pmrs.length === 3) metrics.pmr = round((pmrs[0] + pmrs[1] + pmrs[2]) / 3, 2);
      if (qs.length === 3) metrics.avgQuestions = round((qs[0] + qs[1] + qs[2]) / 3, 2);
      rows.push({
        model: guardSnapshot(curBase),
        harness: HARNESS_MAP[raw] ?? raw,
        score: round((ambCov + expCov + infCov) / 3, 2),
        metrics,
      });
    }
    if (rows.length < 12) throw new Error(`clarifybench: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
