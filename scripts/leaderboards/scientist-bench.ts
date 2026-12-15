import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables } from '../lib/boards/pb2-grad-ax-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2505.18705';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'scientist-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from Scientist-Bench (arXiv:2505.18705, Table 5), licensed under CC BY 4.0.',
  parts: {
    comparable: { name: 'Comparable Rate', group: 'Overall', unit: '%', better: 'higher' },
    acc2021: { name: 'ICLR 2021 Acc Better', group: 'Year', unit: '%', better: 'higher' },
    acc2022: { name: 'ICLR 2022 Acc Better', group: 'Year', unit: '%', better: 'higher' },
    acc2023: { name: 'ICLR 2023 Acc Better', group: 'Year', unit: '%', better: 'higher' },
  },
  stats: {
    avgRating: { name: 'Overall Mean Rating Difference', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall Paper Review Agent alignment accuracy (Acc Better, %) with human ICLR accept/reject decisions across 2021 to 2023 papers in Table 5 of Scientist-Bench (arXiv:2505.18705), with Comparable rate and per-year accuracies in parts and mean rating difference in stats. Higher is better. Undated Gemini 2.0 Flash, GPT-4o, and Claude 3.5 Sonnet snapshots are guarded.',
  aliases: {
    'o3-mini': 'o3-mini',
    'Claude-3.7-Sonnet': 'claude-3-7-sonnet',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t5 = tables.find((t) => /Table 5\s*:\s*Paper Review Agent Alignment/i.test(t.caption));
    if (!t5) throw new Error('scientist-bench: Table 5 not found');

    const headers = t5.rows[0]?.slice(2) ?? [];
    if (headers.length !== 5) throw new Error(`scientist-bench: expected 5 model columns in Table 5, got ${headers.length}`);

    const findRow = (yr: string, metricRe: RegExp) =>
      t5.rows.find((r) => (r[0] ?? '').trim() === yr && metricRe.test((r[1] ?? '').trim()));

    const rOverallAcc = findRow('Overall', /Acc Better/i);
    const rOverallComp = findRow('Overall', /Comparable/i);
    const rOverallRat = findRow('Overall', /Average Rating/i);
    const r2021 = findRow('2021', /Acc Better/i);
    const r2022 = findRow('2022', /Acc Better/i);
    const r2023 = findRow('2023', /Acc Better/i);
    if (!rOverallAcc || !rOverallComp || !rOverallRat || !r2021 || !r2022 || !r2023) {
      throw new Error('scientist-bench: missing expected metric rows in Table 5');
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < headers.length; i++) {
      const col = i + 2;
      const raw = headers[i].trim();
      let model = raw;
      if (/^Claude-3\.5$/i.test(raw)) model = 'Claude 3.5 Sonnet (snapshot unspecified)';
      else if (/^Claude-3\.7$/i.test(raw)) model = 'Claude-3.7-Sonnet';
      else model = guardSnapshot(raw);

      const score = firstNum(rOverallAcc[col]);
      const comparable = firstNum(rOverallComp[col]);
      const avgRating = firstNum(rOverallRat[col]);
      const acc2021 = firstNum(r2021[col]);
      const acc2022 = firstNum(r2022[col]);
      const acc2023 = firstNum(r2023[col]);
      if (
        score === undefined ||
        comparable === undefined ||
        avgRating === undefined ||
        acc2021 === undefined ||
        acc2022 === undefined ||
        acc2023 === undefined
      ) {
        continue;
      }
      rows.push({
        model,
        score,
        metrics: { comparable, acc2021, acc2022, acc2023, avgRating },
      });
    }
    if (rows.length !== 5) throw new Error(`scientist-bench: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
