// Gorilla APIBench evaluates LLMs on generating accurate ML API calls for TorchHub, HuggingFace, and TensorFlow Hub.
// Reads Table 1 from the arXiv HTML paper, reporting unweighted mean AST overall accuracy (%) across the three API hubs per retriever setting.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2305.15334';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'gorilla-api-bench',
  url: 'https://arxiv.org/abs/2305.15334',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean of overall AST accuracy (%) across TorchHub, HuggingFace, and TensorFlow Hub from Table 1, separated by retriever setting.',
  parts: {
    torchhub: 'TorchHub',
    huggingface: 'HuggingFace',
    tensorflowhub: 'TensorFlow Hub',
  },
  stats: {
    hallucination: { name: 'Mean hallucination rate', unit: '%', better: 'lower' },
    error: { name: 'Mean AST error rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find(
      (t) => t[0]?.includes('TorchHub') && t[0]?.includes('HuggingFace') && t[0]?.includes('TensorFlow Hub'),
    );
    if (!table) throw new Error('Gorilla APIBench Table 1 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const m = raw.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
      if (!m) continue;
      const model = m[1].trim();
      const setting = m[2].trim();
      const th = num(r[1]);
      const hf = num(r[4]);
      const tf = num(r[7]);
      if (th === undefined || hf === undefined || tf === undefined) continue;
      const metrics: Record<string, number> = {
        torchhub: th,
        huggingface: hf,
        tensorflowhub: tf,
      };
      const hallus = [num(r[2]), num(r[5]), num(r[8])].filter((x): x is number => x !== undefined);
      const errs = [num(r[3]), num(r[6]), num(r[9])].filter((x): x is number => x !== undefined);
      if (hallus.length === 3) metrics.hallucination = r2((hallus[0] + hallus[1] + hallus[2]) / 3);
      if (errs.length === 3) metrics.error = r2((errs[0] + errs[1] + errs[2]) / 3);
      rows.push({
        model,
        setting,
        score: r2((th + hf + tf) / 3),
        metrics,
      });
    }
    return checked(rows, 20);
  },
};

export default board;
