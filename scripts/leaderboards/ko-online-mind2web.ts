// Ko-Online-Mind2Web: 312 live Korean browser-agent tasks across 104 Korean websites by KAIST MLP Lab (KORMo-VL).
// Reads the authors' evaluation table in the KORMo-Web-11B model card (GPT-6 judge on all 312 Korean tasks).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://huggingface.co/KORMo-VL/KORMo-Web-11B';
const FEED = `${PAGE}/raw/main/README.md`;

const board: Leaderboard = {
  benchmark: 'ko-online-mind2web',
  static: 'paper',
  url: PAGE,
  feed: FEED,
  terms: 'Published by KAIST MLP Lab (KORMo-VL) under Apache-2.0 on Hugging Face.',
  stats: {
    onlineMind2WebEn: { name: 'Online-Mind2Web EN', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const table = markdownTables(md).find((t) => t[0]?.includes('Online-Mind2Web KO'));
    if (!table) throw new Error('Ko-Online-Mind2Web results table missing');
    const head = table[0];
    const sizeCol = head.indexOf('Size');
    const enCol = head.indexOf('Online-Mind2Web EN');
    const koCol = head.indexOf('Online-Mind2Web KO');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const raw = r[0]?.trim();
      const score = num(r[koCol]);
      if (!raw || score === undefined) continue;
      const model = raw.replace(/\s*\((?:ours|base|proprietary)\)\s*$/i, '').trim();
      const pMatch = r[sizeCol]?.match(/^([\d.]+)\s*B/i);
      const params = pMatch ? Number(pMatch[1]) : undefined;
      const en = num(r[enCol]);
      rows.push({
        model,
        score,
        setting: 'GPT-6 judge',
        params,
        open: /\(proprietary\)/i.test(raw) ? false : undefined,
        metrics: en === undefined ? undefined : { onlineMind2WebEn: en },
      });
    }
    return checked(rows, 5);
  },
};

export default board;
