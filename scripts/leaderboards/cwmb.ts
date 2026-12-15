import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables, round } from '../lib/boards/pb2-grad-ax-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2405.15383';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'cwmb',
  static: 'paper',
  harnesses: 'system',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from Code World Models Benchmark (CWMB, arXiv:2405.15383, Tables 2 and 5), licensed under CC BY 4.0.',
  stats: {
    maxNewTokens: { name: 'Maximum new tokens', unit: 'tokens', note: 'Backbone generation limit in Appendix B for GIF-MCTS.' },
  },
  parts: {
    discreteAcc: { name: 'Discrete Action Accuracy', group: 'Accuracy', unit: 'score', better: 'higher' },
    continuousAcc: { name: 'Continuous Action Accuracy', group: 'Accuracy', unit: 'score', better: 'higher' },
    discreteReturn: { name: 'Discrete Normalized Return', group: 'Planning Return', unit: 'score', better: 'higher' },
    continuousReturn: { name: 'Continuous Normalized Return', group: 'Planning Return', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean Code World Model synthesis accuracy (0 to 1 scale) averaged across Discrete and Continuous Action Space Gymnasium environments in Table 2 of the CWMB paper (arXiv:2405.15383), comparing GIF-MCTS and WorldCoder synthesis harnesses with per-space accuracy and normalized planning return in parts. Higher is better. Undated GPT-4 Turbo snapshot is guarded.',
  aliases: {
    'Llama 3 70B': 'llama-3-70b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table 2:\s*CWMB:\s*main results/i.test(t.caption));
    if (!t2) throw new Error('cwmb: Table 2 not found');

    const t5 = tables.find((t) => /Table 5:\s*Llama 3 hyperparameters/.test(t.caption)
      && /GPT-4 Turbo.*same value/.test(t.caption));
    const cap = t5?.rows.find((r) => r[0] === 'max_new_tokens')?.[1];
    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const seeds = r[0]?.match(/\((\d+)\s+seeds?\)$/i);
      const rawModel = (r[0] ?? '').replace(/\s*\(\d+\s*seeds?\)\s*/gi, '').trim();
      const rawMethod = (r[1] ?? '').replace(/\s*\(ours\)\s*/gi, '').trim();
      if (!rawModel || !rawMethod) continue;
      const discreteAcc = firstNum(r[3]);
      const discreteReturn = firstNum(r[4]);
      const continuousAcc = firstNum(r[5]);
      const continuousReturn = firstNum(r[6]);
      if (
        discreteAcc === undefined ||
        discreteReturn === undefined ||
        continuousAcc === undefined ||
        continuousReturn === undefined
      ) {
        continue;
      }
      rows.push({
        model: guardSnapshot(rawModel),
        harness: rawMethod,
        ...(seeds ? { trials: Number(seeds[1]) } : {}),
        score: round((discreteAcc + continuousAcc) / 2, 3),
        metrics: {
          discreteAcc, continuousAcc, discreteReturn, continuousReturn,
          ...(rawMethod === 'GIF-MCTS' && ['GPT-4 Turbo', 'Llama 3 70B'].includes(rawModel)
            && cap && /^\d+$/.test(cap) ? { maxNewTokens: Number(cap) } : {}),
        },
      });
    }
    if (rows.length !== 4) throw new Error(`cwmb: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
