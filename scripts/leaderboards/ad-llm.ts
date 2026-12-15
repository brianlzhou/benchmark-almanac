import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables, round } from '../lib/boards/pb2-grad-ax-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2412.11142';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'ad-llm',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms: 'Static paper results from AD-LLM (arXiv:2412.11142, Table 1).',
  parts: {
    agNews: { name: 'AG News AUROC', group: 'Dataset', unit: '%', better: 'higher' },
    bbcNews: { name: 'BBC News AUROC', group: 'Dataset', unit: '%', better: 'higher' },
    imdbReviews: { name: 'IMDB Reviews AUROC', group: 'Dataset', unit: '%', better: 'higher' },
    n24News: { name: 'N24 News AUROC', group: 'Dataset', unit: '%', better: 'higher' },
    smsSpam: { name: 'SMS Spam AUROC', group: 'Dataset', unit: '%', better: 'higher' },
    normalOnlyAuroc: { name: 'Normal-Only Setting AUROC', group: 'Setting', unit: '%', better: 'higher' },
    meanAuprc: { name: 'Mean AUPRC', group: 'Metric', unit: '%', better: 'higher' },
  },
  headline:
    'Mean AUROC (%) across five NLP anomaly detection datasets (AG News, BBC News, IMDB Reviews, N24 News, SMS Spam) under Setting 2 (with normal and anomaly class descriptions) in Table 1 of AD-LLM (arXiv:2412.11142), scaled from 0 to 1 proportions with per-dataset AUROC, Setting 1 normal-only AUROC, and mean AUPRC in parts. Higher is better. Undated GPT-4o and DeepSeek-V3 snapshots are guarded.',
  aliases: {
    'Llama 3.1 8B Instruct': 'llama-3-1-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /Table 1:\s*Performance comparison of LLM-based detectors/i.test(t.caption));
    if (!t1) throw new Error('ad-llm: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let currentModel = '';
    let normalOnly: number | undefined;
    for (const r of t1.rows.slice(2)) {
      const c0 = (r[0] ?? '').trim();
      const c1 = (r[1] ?? '').trim();
      if (!c0 && c1 && !/^\d/.test(c1)) {
        currentModel = c1;
        normalOnly = undefined;
        continue;
      }
      if (/^(?:Best|Second-best)\s+Baseline/i.test(c0)) break;
      if (!currentModel) continue;

      const aurocs = [1, 3, 5, 7, 9].map((idx) => firstNum(r[idx]));
      const auprcs = [2, 4, 6, 8, 10].map((idx) => firstNum(r[idx]));
      if (aurocs.some((v) => v === undefined) || auprcs.some((v) => v === undefined)) continue;
      const a = aurocs as number[];
      const p = auprcs as number[];
      const meanAuroc = round((a.reduce((x, y) => x + y, 0) / 5) * 100, 2);

      if (/^\(1\)/.test(c0)) {
        normalOnly = meanAuroc;
      } else if (/^\(2\)/.test(c0)) {
        const metrics: Record<string, number> = {
          agNews: round(a[0] * 100, 2),
          bbcNews: round(a[1] * 100, 2),
          imdbReviews: round(a[2] * 100, 2),
          n24News: round(a[3] * 100, 2),
          smsSpam: round(a[4] * 100, 2),
          meanAuprc: round((p.reduce((x, y) => x + y, 0) / 5) * 100, 2),
        };
        if (normalOnly !== undefined) metrics.normalOnlyAuroc = normalOnly;
        rows.push({
          model: guardSnapshot(currentModel),
          score: meanAuroc,
          metrics,
        });
      }
    }
    if (rows.length !== 3) throw new Error(`ad-llm: expected 3 LLM rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
