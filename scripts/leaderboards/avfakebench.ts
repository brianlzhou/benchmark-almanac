import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxSpanTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.21251';

export default {
  benchmark: 'avfakebench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AVFakeBench (arXiv:${ARXIV}) HTML Table 3, licensed under CC BY 4.0.`,
  headline:
    'Unweighted mean across the four AVFakeBench evaluation tasks from Table 3 (Binary Authenticity Judgment Overall ACC, Multiple-Choice Forgery Classification Overall ACC, Forgery Detail Selection Overall ACC, and Open-Ended Forgery Explanation Overall GPT-Score, all %), with per-task Overall scores in parts and F1 scores in stats.',
  parts: {
    binaryJudgment: { name: 'Binary Authenticity Judgment (ACC)', group: 'Task' },
    forgeryClassification: { name: 'Multiple-Choice Forgery Classification (ACC)', group: 'Task' },
    detailSelection: { name: 'Forgery Detail Selection (ACC)', group: 'Task' },
    forgeryExplanation: { name: 'Open-Ended Forgery Explanation (GPT-Score)', group: 'Task' },
  },
  stats: {
    binaryJudgmentF1: { name: 'Binary Authenticity Judgment F1', unit: '%', better: 'higher' },
    forgeryClassificationF1: { name: 'Forgery Classification F1', unit: '%', better: 'higher' },
    detailSelectionF1: { name: 'Forgery Detail Selection F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxSpanTables(html).find(
      (x) => /Table 3\b/i.test(x.caption) && /AVFakeBench/i.test(x.caption),
    );
    if (!t) throw new Error('avfakebench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(3)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(?:expert detection|proprietary|open-source)/i.test(raw)) continue;

      const bjF1 = firstNum(r[5]);
      const bjAcc = firstNum(r[6]);
      const mcF1 = firstNum(r[11]);
      const mcAcc = firstNum(r[12]);
      const dsF1 = firstNum(r[17]);
      const dsAcc = firstNum(r[18]);
      const erScore = firstNum(r[21]);

      // Skip task-specific detectors evaluated only on Binary Judgment
      if (bjAcc === undefined || mcAcc === undefined || dsAcc === undefined || erScore === undefined) {
        continue;
      }

      const metrics: Record<string, number> = {
        binaryJudgment: round(bjAcc, 2),
        forgeryClassification: round(mcAcc, 2),
        detailSelection: round(dsAcc, 2),
        forgeryExplanation: round(erScore, 2),
      };
      if (bjF1 !== undefined) metrics.binaryJudgmentF1 = round(bjF1, 2);
      if (mcF1 !== undefined) metrics.forgeryClassificationF1 = round(mcF1, 2);
      if (dsF1 !== undefined) metrics.detailSelectionF1 = round(dsF1, 2);

      const score = round((bjAcc + mcAcc + dsAcc + erScore) / 4, 2);
      rows.push({
        model: guardSnapshot(raw),
        score,
        metrics,
      });
    }

    if (rows.length < 10) throw new Error(`avfakebench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
