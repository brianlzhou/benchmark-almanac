import { fetchArxivHtml, firstNum, parseLtxTables } from '../lib/boards/pb2-grad-ax-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2212.09739';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'simpeval',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from SimpEval 2022 (arXiv:2212.09739, Table 7), licensed under CC BY-SA 4.0.',
  parts: {
    simpDaAvg: { name: 'SimpDA 2022 Average', group: 'Human Evaluation', unit: 'score', better: 'higher' },
    simpLikertAvg: { name: 'SimpLikert 2022 Average', group: 'Human Evaluation', unit: 'score', better: 'higher' },
    zeroShot: { name: 'SimpEval 2022 (0-Shot)', group: 'Shot', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall human-rated text simplification score (0 to 100 scale) on SimpEval 2022 in Table 7 of arXiv:2212.09739, with SimpDA 2022 and SimpLikert 2022 averages in parts. Higher is better. Human baselines are excluded, footnote 2 specifies GPT-3.5 as text-davinci-003 (5-shot headline with 0-shot in parts), and fine-tuned T5-3B is kept distinct from base T5-3B.',
  aliases: {
    'text-davinci-003': 'davinci-003',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t7 = tables.find((t) => /Table 7:\s*Model and human simplification quality/i.test(t.caption));
    if (!t7) throw new Error('simpeval: Table 7 not found');

    let davinciZero: number | undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of t7.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || /^Human/i.test(name)) continue;
      const likertAvg = firstNum(r[4]);
      const daAvg = firstNum(r[8]);
      const overall = firstNum(r[9]);
      if (overall === undefined || likertAvg === undefined || daAvg === undefined) continue;
      if (/^GPT-3\.5 \(zero-shot\)$/i.test(name)) {
        davinciZero = overall;
        continue;
      }
      if (/^GPT-3\.5 \(5-shot\)$/i.test(name)) {
        rows.push({
          model: 'text-davinci-003',
          score: overall,
          metrics: { simpDaAvg: daAvg, simpLikertAvg: likertAvg },
        });
      } else if (/^T5-3B$/i.test(name)) {
        rows.push({
          model: 'T5-3B+SimpFT',
          score: overall,
          metrics: { simpDaAvg: daAvg, simpLikertAvg: likertAvg },
        });
      } else {
        rows.push({
          model: name,
          score: overall,
          metrics: { simpDaAvg: daAvg, simpLikertAvg: likertAvg },
        });
      }
    }
    if (davinciZero !== undefined) {
      const d = rows.find((x) => x.model === 'text-davinci-003');
      if (d && d.metrics) d.metrics.zeroShot = davinciZero;
    }
    if (rows.length !== 3) throw new Error(`simpeval: expected 3 model rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
