import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.07250';

export default {
  benchmark: 'mvu-eval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MVU-Eval (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 3.`,
  headline: 'Overall multi-video understanding accuracy (%) on MVU-Eval from Table 3, with perception and reasoning competency scores in parts.',
  parts: {
    objectRecognition: { name: 'Object Recognition', group: 'Perception' },
    spatialUnderstanding: { name: 'Spatial Understanding', group: 'Perception' },
    counting: { name: 'Counting', group: 'Perception' },
    comparison: { name: 'Comparison', group: 'Perception' },
    knowledgeReasoning: { name: 'Knowledge-Intensive Reasoning', group: 'Reasoning' },
    inContextLearning: { name: 'In-Context Learning', group: 'Reasoning' },
    rag: { name: 'Retrieval-Augmented Generation', group: 'Reasoning' },
    temporalReasoning: { name: 'Temporal Reasoning', group: 'Reasoning' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3:/i.test(x.caption) && /MVU-Eval/i.test(x.caption));
    if (!t) throw new Error('mvu-eval: Table 3 not found');

    const keys = [
      'objectRecognition', 'spatialUnderstanding', 'counting', 'comparison',
      'knowledgeReasoning', 'inContextLearning', 'rag', 'temporalReasoning',
    ];
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').replace(/\s*\([^)]*\d{4}[^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(?:Closed-Sourced|Open-Sourced|Model Size|\d+B\s*<|Random\b)/i.test(raw)) continue;
      const overall = firstNum(r[1]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < keys.length; i++) {
        const v = firstNum(r[2 + i]);
        if (v !== undefined) metrics[keys[i]] = round(v, 1);
      }
      const model = /^MiniCPM-V$/i.test(raw)
        ? 'MiniCPM-V (version unspecified)'
        : guardSnapshot(raw);
      rows.push({
        model,
        score: round(overall, 1),
        metrics,
      });
    }
    if (rows.length < 20) throw new Error(`mvu-eval: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
