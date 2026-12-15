import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2607.02934';

export default {
  benchmark: 'matphasebench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MatPhaseBench (arXiv:${ARXIV}) HTML Table VI, licensed under CC BY 4.0.`,
  headline:
    'BERTScore Recall (%, scaled from 0 to 1) on MatPhaseBench from Table VI, matching the paper primary ranking column, with BERTScore F1, ROUGE-1, and ROUGE-L in stats.',
  stats: {
    bertscoreF1: { name: 'BERTScore F1', unit: '%', better: 'higher' },
    rouge1Recall: { name: 'ROUGE-1 Recall', unit: '%', better: 'higher' },
    rouge1F1: { name: 'ROUGE-1 F1', unit: '%', better: 'higher' },
    rougeLRecall: { name: 'ROUGE-L Recall', unit: '%', better: 'higher' },
    rougeLF1: { name: 'ROUGE-L F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t6 = tables.find(
      (x) => /TABLE VI\b/i.test(x.caption) && /Performance on MatPhaseBench/i.test(x.caption),
    );
    if (!t6) throw new Error('matphasebench: Table VI not found');

    const rows: LeaderboardRow[] = [];
    let isOpen: boolean | undefined;

    for (const r of t6.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      if (/^Closed-source/i.test(raw)) {
        isOpen = false;
        continue;
      }
      if (/^Open-source/i.test(raw)) {
        isOpen = true;
        continue;
      }
      if (isRefRow(raw) || /^Avg\./i.test(raw)) continue;

      const bsRec = firstNum(r[1]);
      if (bsRec === undefined) continue;

      const metrics: Record<string, number> = {};
      const bsF1 = firstNum(r[2]);
      const r1Rec = firstNum(r[3]);
      const r1F1 = firstNum(r[4]);
      const rLRec = firstNum(r[5]);
      const rLF1 = firstNum(r[6]);
      if (bsF1 !== undefined) metrics.bertscoreF1 = round(bsF1 * 100, 2);
      if (r1Rec !== undefined) metrics.rouge1Recall = round(r1Rec * 100, 2);
      if (r1F1 !== undefined) metrics.rouge1F1 = round(r1F1 * 100, 2);
      if (rLRec !== undefined) metrics.rougeLRecall = round(rLRec * 100, 2);
      if (rLF1 !== undefined) metrics.rougeLF1 = round(rLF1 * 100, 2);

      const row: LeaderboardRow = {
        model: guardSnapshot(raw),
        score: round(bsRec * 100, 2),
        metrics,
      };
      if (isOpen !== undefined) row.open = isOpen;
      rows.push(row);
    }

    if (rows.length < 13) throw new Error(`matphasebench: expected >=13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
