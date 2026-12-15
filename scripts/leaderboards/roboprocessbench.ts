import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.13040';
const SOURCE_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const MODEL_ALIAS: Record<string, string> = {
  'InternVL-3-8B': 'InternVL3-8B',
  'InternVL-3.5-8B': 'InternVL3.5-8B',
  'InternVL-3-38B': 'InternVL3-38B',
  'InternVL-3.5-38B': 'InternVL3.5-38B',
};

const board: Leaderboard = {
  benchmark: 'roboprocessbench',
  static: 'paper',
  url: SOURCE_URL,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Unweighted mean accuracy (%) across all 12 robotic manipulation diagnostic tasks (4 static monitoring and 8 dynamic reasoning tasks) from Table 3 of arXiv:2606.13040. Static Monitoring and Dynamic Reasoning averages are in parts.',
  headline: 'Mean accuracy across all 12 robotic manipulation process tasks (Table 3)',
  parts: {
    staticMonitoring: { name: 'Static Monitoring', unit: '%', better: 'higher', note: 'Mean accuracy across 4 static monitoring tasks: T1, T2, T4, and T10 (Table 3)' },
    dynamicReasoning: { name: 'Dynamic Reasoning', unit: '%', better: 'higher', note: 'Mean accuracy across 8 dynamic reasoning tasks: T3, T5, T6, T7, T8, T9, T11, and T12 (Table 3)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t3 = tables.find((t) => /Table\s*3\b/i.test(t.caption) && /RoboProcessBench/i.test(t.caption));
    if (!t3) throw new Error('roboprocessbench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t3.rows.slice(2)) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-Source VLMs$/i.test(heading)) open = true;
        else if (/^Closed-Source VLMs$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw) || /VLMs$/i.test(raw)) continue;
      const vals = r.slice(1, 13).map((c) => firstNum(c));
      if (vals.length < 12 || vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];

      const staticAvg = round((nums[0] + nums[1] + nums[2] + nums[3]) / 4);
      const dynamicAvg = round(nums.slice(4).reduce((a, b) => a + b, 0) / 8);
      const overall = round(nums.reduce((a, b) => a + b, 0) / 12);

      const mapped = MODEL_ALIAS[raw] ?? guardSnapshot(raw);
      rows.push({
        ...(open !== undefined ? { open } : {}),
        model: mapped,
        score: overall,
        metrics: { staticMonitoring: staticAvg, dynamicReasoning: dynamicAvg },
      });
    }
    return rows;
  },
};

export default board;
