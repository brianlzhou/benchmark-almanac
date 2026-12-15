import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseHtmlTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://autogaze.github.io';

export default {
  benchmark: 'hlvid',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper evaluation table published on the official AutoGaze / HLVid project page (autogaze.github.io).',
  headline: 'HLVid (test) high-resolution long-video question-answering accuracy (%) from the official project page.',
  aliases: {
    'InternVL3.5-8B': 'internvl3-5-8b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'VideoLLaMA3-7B': 'videollama3-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbl = parseHtmlTables(html).find((t) => /HLVid/i.test(t[1]?.join(' ') ?? ''));
    if (!tbl) throw new Error('hlvid: evaluation table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^\(vs\./i.test(raw)) continue;
      const score = num(r[10]);
      if (score === undefined) continue;
      const model = raw === 'LLaVA-OV-8B' ? 'LLaVA-OV-8B' : guardUndated(raw);
      rows.push({ model, score });
    }
    if (rows.length < 10) throw new Error(`hlvid: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
