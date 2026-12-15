// TableQAEval (TableQAKit): numerical, multi-hop, and structured reasoning over long tabular contexts.
// Reads the live leaderboard Markdown table in lfy79001/TableQAKit on GitHub.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://github.com/lfy79001/TableQAKit#leaderboard';
const FEED = 'https://raw.githubusercontent.com/lfy79001/TableQAKit/main/README.md';

const board: Leaderboard = {
  benchmark: 'tableqaeval',
  url: PAGE,
  feed: FEED,
  terms: 'Published publicly under the MIT license in lfy79001/TableQAKit.',
  aliases: {
    'Turbo-16k-0613': 'gpt-3-5-turbo-16k',
    'LLaMA2-7b-chat': 'llama-2-chat-7b',
    'ChatGLM2-6b-8k': 'chatglm2-6b',
    'LLaMA2-7b-4k': 'llama-2-7b',
  },
  parts: {
    numerical: { name: 'Numerical Reasoning', group: 'Reasoning', unit: '%' },
    multiHop: { name: 'Multi-hop Reasoning', group: 'Reasoning', unit: '%' },
    structured: { name: 'Structured Reasoning', group: 'Reasoning', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const table = markdownTables(md).find((t) => t[0]?.[0] === 'Model' && t[0]?.includes('Numerical Reasoning') && t[0]?.includes('Total'));
    if (!table) throw new Error('TableQAEval leaderboard table missing');
    const head = table[0];
    const pCol = head.indexOf('Parameters');
    const numCol = head.indexOf('Numerical Reasoning');
    const mhCol = head.indexOf('Multi-hop Reasoning');
    const stCol = head.indexOf('Structured Reasoning');
    const totCol = head.indexOf('Total');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const rawModel = r[0]?.trim();
      const score = num(r[totCol]);
      if (!rawModel || score === undefined) continue;
      const pMatch = pCol >= 0 ? r[pCol]?.match(/^([\d.]+)\s*B/i) : null;
      const params = pMatch ? Number(pMatch[1]) : undefined;
      const metrics: Record<string, number> = {};
      const nVal = num(r[numCol]);
      const mhVal = num(r[mhCol]);
      const stVal = num(r[stCol]);
      if (nVal !== undefined) metrics.numerical = nVal;
      if (mhVal !== undefined) metrics.multiHop = mhVal;
      if (stVal !== undefined) metrics.structured = stVal;

      const hasPinned = /0613/.test(rawModel);
      rows.push({
        model: guardFrontierSnapshot(rawModel, hasPinned),
        score,
        params,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 5, 'TableQAEval');
  },
};

export default board;
