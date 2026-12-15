// BFCL-TR: 250-example Turkish translation of BFCL v3 single-turn AST function-calling categories.
// Reads the live leaderboard markdown table in the Hugging Face dataset card (TR accuracy %, EN accuracy % in parts).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://huggingface.co/datasets/enescobann/bfcl-tr';
const FEED = `${PAGE}/raw/main/README.md`;

const board: Leaderboard = {
  benchmark: 'bfcl-tr',
  url: PAGE,
  feed: FEED,
  terms: 'Published by the benchmark author on Hugging Face under the dataset card license; attribution applies.',
  parts: {
    en: { name: 'English (original BFCL subset)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const table = markdownTables(md).find((t) => t[0]?.[0] === 'Model' && t[0]?.includes('TR') && t[0]?.includes('EN'));
    if (!table) throw new Error('BFCL-TR leaderboard table missing');
    const head = table[0];
    const pCol = head.indexOf('Parametre');
    const trCol = head.indexOf('TR');
    const enCol = head.indexOf('EN');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const rawModel = r[0]?.trim();
      const score = num(r[trCol]);
      if (!rawModel || score === undefined) continue;
      const isBase = /\(taban\)$/i.test(rawModel);
      const model = rawModel.replace(/\s*\(taban\)$/i, '').trim();
      const paramsMatch = r[pCol]?.match(/^([\d.]+)\s*B/i);
      const params = paramsMatch ? Number(paramsMatch[1]) : undefined;
      const en = num(r[enCol]);
      rows.push({
        model,
        score,
        setting: isBase ? 'base' : undefined,
        params,
        metrics: en === undefined ? undefined : { en },
      });
    }
    return checked(rows, 5);
  },
};

export default board;
