import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables, round } from '../lib/boards/pb2-grad-ax-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2303.12528';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'mega-multilingual',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms: 'Static paper results from MEGA (arXiv:2303.12528, Table 1), licensed under CC BY 4.0.',
  parts: {
    xnli: { name: 'XNLI', group: 'Classification', unit: '%', better: 'higher' },
    pawsX: { name: 'PAWS-X', group: 'Classification', unit: '%', better: 'higher' },
    xcopa: { name: 'XCOPA', group: 'Classification', unit: '%', better: 'higher' },
    xstorycloze: { name: 'XStoryCloze', group: 'Classification', unit: '%', better: 'higher' },
    xquadF1: { name: 'XQuAD F1', group: 'QA', unit: '%', better: 'higher' },
    tydiqaF1: { name: 'TyDiQA-GoldP F1', group: 'QA', unit: '%', better: 'higher' },
    mlqaF1: { name: 'MLQA F1', group: 'QA', unit: '%', better: 'higher' },
  },
  headline:
    'Mean score (%) across the seven core multilingual classification and QA benchmarks (XNLI, PAWS-X, XCOPA, XStoryCloze, XQuAD F1, TyDiQA-GoldP F1, MLQA F1) in Table 1 of the MEGA paper (arXiv:2303.12528) under native monolingual prompting (excluding Translate-Test and task-specific fine-tuned encoders). Higher is better. Undated gpt-3.5-turbo and gpt-4-32k snapshots are guarded.',
  aliases: {
    'text-davinci-003': 'davinci-003',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /Table 1:\s*Average performance across languages in each of the different datasets/i.test(t.caption));
    if (!t1) throw new Error('mega-multilingual: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let inFineTuned = false;
    for (const r of t1.rows.slice(3)) {
      const name = (r[0] ?? '').trim();
      if (!name) continue;
      if (/^Fine-tuned Baselines$/i.test(name)) {
        inFineTuned = true;
        continue;
      }
      if (/^(?:Prompt-Based Baselines|Open AI Models)$/i.test(name)) {
        inFineTuned = false;
        continue;
      }
      if (inFineTuned || /\(TT\)/i.test(name)) continue;

      const xnli = firstNum(r[1]);
      const pawsX = firstNum(r[2]);
      const xcopa = firstNum(r[3]);
      const xstorycloze = firstNum(r[4]);
      const xquadF1 = firstNum(r[5]);
      const tydiqaF1 = firstNum(r[6]);
      const mlqaF1 = firstNum(r[7]);
      const vals = [xnli, pawsX, xcopa, xstorycloze, xquadF1, tydiqaF1, mlqaF1].filter(
        (v): v is number => v !== undefined,
      );
      if (vals.length < 6) continue;

      let model = name;
      if (/^gpt-4-32k$/i.test(name)) model = 'GPT-4-32k (snapshot unspecified)';
      else if (/^BLOOMZ$/i.test(name)) model = 'BLOOMZ (size unspecified)';
      else model = guardSnapshot(name);

      const metrics: Record<string, number> = {};
      if (xnli !== undefined) metrics.xnli = xnli;
      if (pawsX !== undefined) metrics.pawsX = pawsX;
      if (xcopa !== undefined) metrics.xcopa = xcopa;
      if (xstorycloze !== undefined) metrics.xstorycloze = xstorycloze;
      if (xquadF1 !== undefined) metrics.xquadF1 = xquadF1;
      if (tydiqaF1 !== undefined) metrics.tydiqaF1 = tydiqaF1;
      if (mlqaF1 !== undefined) metrics.mlqaF1 = mlqaF1;

      rows.push({
        model,
        score: round(vals.reduce((a, b) => a + b, 0) / vals.length, 2),
        metrics,
      });
    }
    if (rows.length !== 4) throw new Error(`mega-multilingual: expected 4 prompt-based LLM rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
