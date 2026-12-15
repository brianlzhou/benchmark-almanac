// INTERVENE: urban intervention understanding and visualization benchmark on 811 before/after photo pairs.
// Reads the Track 1 Understanding table (3,097 questions) from the Hugging Face dataset card.
// Headline is Track 1 Exact accuracy (mean of U1 Recognition, U2 Attribution, U3 Planning); F1 and subtasks are in parts/stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://huggingface.co/datasets/moneyzz432/intervene-bench';
const FEED = `${PAGE}/raw/main/README.md`;

const pair = (cell: string | undefined): [number, number] | undefined => {
  const m = cell?.match(/([\d.]+)\s*\/\s*([\d.]+)/);
  return m ? [Number(m[1]), Number(m[2])] : undefined;
};

const board: Leaderboard = {
  benchmark: 'intervene',
  static: 'paper',
  url: PAGE,
  feed: FEED,
  terms: 'Published by the INTERVENE authors on Hugging Face; source attribution and dataset terms apply.',
  headline: 'Track 1 Understanding Exact accuracy (%) across all 3,097 questions (mean of U1 Recognition, U2 Attribution, and U3 Planning)',
  parts: {
    u1Exact: { name: 'U1 Recognition (Exact)', group: 'Task', unit: '%' },
    u2Exact: { name: 'U2 Attribution (Exact)', group: 'Task', unit: '%' },
    u3Exact: { name: 'U3 Planning (Exact)', group: 'Task', unit: '%' },
    u1F1: { name: 'U1 Recognition (F1)', group: 'Task F1', unit: '%' },
    u2F1: { name: 'U2 Attribution (F1)', group: 'Task F1', unit: '%' },
    u3F1: { name: 'U3 Planning (F1)', group: 'Task F1', unit: '%' },
  },
  stats: {
    track1F1: { name: 'Track 1 F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const table = markdownTables(md).find((t) => t[0]?.[0] === 'Model' && t[0]?.some((c) => /U1 Recognition/i.test(c)));
    if (!table) throw new Error('INTERVENE Track 1 table missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = r[0]?.trim();
      const t1 = pair(r[4]);
      if (!model || !t1 || /^random$/i.test(model)) continue;
      const u1 = pair(r[1]);
      const u2 = pair(r[2]);
      const u3 = pair(r[3]);
      const metrics: Record<string, number> = { track1F1: t1[1] };
      if (u1) Object.assign(metrics, { u1Exact: u1[0], u1F1: u1[1] });
      if (u2) Object.assign(metrics, { u2Exact: u2[0], u2F1: u2[1] });
      if (u3) Object.assign(metrics, { u3Exact: u3[0], u3F1: u3[1] });
      rows.push({ model, score: t1[0], metrics });
    }
    return checked(rows, 10);
  },
};

export default board;
