import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.23092';

// Paper does not specify Instruct vs Thinking for Qwen3-VL variants or a snapshot for Gemini-2.5-Pro;
// normalizing Qwen3-XB-vl -> Qwen3-VL-XB allows guardSnapshot to guard all undated/variant-unspecified entries.
const MODEL_MAP: Record<string, string> = {
  'Qwen3-4B-vl': 'Qwen3-VL-4B',
  'Qwen3-8B-vl': 'Qwen3-VL-8B',
  'Qwen3-32B-vl': 'Qwen3-VL-32B',
};

export default {
  benchmark: 'pivotsbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PIVOTSBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 1 and 2.`,
  headline:
    'Unweighted mean of Task 1 six-dimension accuracy (%) across the Social-IQ 2.0 subset (Table 1) and YouTube subset (Table 2), with Social-IQ 2.0 Tasks 1 to 3 and YouTube accuracy in parts.',
  parts: {
    socialIqTask1: { name: 'Social-IQ 2.0 Task 1', group: 'Subset' },
    socialIqTask2: { name: 'Social-IQ 2.0 Task 2', group: 'Subset' },
    socialIqTask3: { name: 'Social-IQ 2.0 Task 3', group: 'Subset' },
    youtubeAvg: { name: 'YouTube Subset', group: 'Subset' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t1 = tables.find(
      (x) => /Table 1\b/i.test(x.caption) && /Social-IQ 2\.0 subset/i.test(x.caption),
    );
    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /YouTube subset/i.test(x.caption),
    );
    if (!t1 || !t2) throw new Error('pivotsbench: Table 1 or Table 2 not found');

    const ytMap = new Map<string, number>();
    for (const r of t2.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const v = firstNum(r[1]);
      if (raw && v !== undefined && !isRefRow(raw)) ytMap.set(raw, v);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Proprietary|Open-sourced/i.test(raw)) continue;
      const siq1 = firstNum(r[1]);
      const siq2 = firstNum(r[8]);
      const siq3 = firstNum(r[9]);
      const yt = ytMap.get(raw);
      if (siq1 === undefined || yt === undefined) continue;

      const model = guardSnapshot(MODEL_MAP[raw] ?? raw, { postAug2026: true });
      const metrics: Record<string, number> = {
        socialIqTask1: round(siq1, 2),
        youtubeAvg: round(yt, 2),
      };
      if (siq2 !== undefined) metrics.socialIqTask2 = round(siq2, 2);
      if (siq3 !== undefined) metrics.socialIqTask3 = round(siq3, 2);

      rows.push({
        model,
        score: round((siq1 + yt) / 2, 2),
        metrics,
      });
    }

    if (rows.length < 5) throw new Error(`pivotsbench: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
