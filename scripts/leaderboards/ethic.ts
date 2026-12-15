// The source reports no overall score. The headline is the plain mean of Recalling F1, Organizing LCS, and Attributing F1 (%), computed by this importer.
// Reads Table 3 from the ETHIC long-context benchmark arXiv HTML paper, keeping Summarizing (1 to 5 score) in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2410.16848';
const r2 = (v: number) => Math.round(v * 100) / 100;

const cleanModel = (s: string) =>
  s
    .replace(/\s+(?:Reid|OpenAI|Yang|Dubey|GLM|Abdin|Xiao|Qian)\b.*$/i, '')
    .replace(/\s*\(\d+(?:\.\d+)?B\)\s*$/i, '')
    .trim();

const board: Leaderboard = {
  benchmark: 'ethic',
  url: 'https://arxiv.org/abs/2410.16848',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Table 3 reports four task metrics with mixed units, so this is the plain mean of the three percentage tasks (Recalling F1, Organizing LCS, and Attributing F1), with Summarizing score in stats.',
  parts: {
    recalling: 'Recalling (F1)',
    organizing: 'Organizing (LCS)',
    attributing: 'Attributing (F1)',
  },
  stats: {
    summarizing: { name: 'Summarizing (1 to 5)', unit: 'score', better: 'higher' },
  },
  aliases: {
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'GLM4-9B-Chat': 'glm-4-9b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[0]?.join('|') === 'Model|Recalling|Summarizing|Organizing|Attributing');
    if (!table) throw new Error('ETHIC Table 3 missing');
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of table.slice(2)) {
      const groupLabel = r[0]?.trim();
      if (groupLabel === 'Open-Source') { open = true; continue; }
      if (groupLabel === 'Proprietary') { open = false; continue; }
      if (groupLabel === 'Training-Free Methods (built upon Llama3.1-8B-Instruct)') { open = undefined; continue; }
      if (!r[0] || r[0] === r[1]) continue;
      const model = cleanModel(r[0]);
      const rec = num(r[1]);
      const sum = num(r[2]);
      const org = num(r[3]);
      const att = num(r[4]);
      if (!model || rec === undefined || org === undefined || att === undefined) continue;
      const metrics: Record<string, number> = { recalling: rec, organizing: org, attributing: att };
      if (sum !== undefined) metrics.summarizing = sum;
      rows.push({
        model,
        ...(open !== undefined ? { open } : {}),
        score: r2((rec + org + att) / 3),
        metrics,
      });
    }
    return checked(rows, 10);
  },
};

export default board;
