import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseMdTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://github.com/MatchLab-Imperial/Hypo3D';
const FEED = 'https://raw.githubusercontent.com/MatchLab-Imperial/Hypo3D/main/README.md';

export default {
  benchmark: 'hypo3d',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Static paper evaluation table in the official MatchLab-Imperial Hypo3D GitHub repository README.',
  headline: 'Exact-match (EM) accuracy (%) on Hypo3D hypothetical 3D spatial reasoning from the official repository README, with partial-match (PM) accuracy in stats.',
  aliases: {
    'Llama-3.2 3B': 'llama-3-2-3b',
    'Qwen2-VL 7B': 'qwen2-vl-7b-instruct',
    'Qwen2-VL 72B': 'qwen2-vl-72b-instruct',
    'LLaVA-OV 7B': 'llava-onevision-7b',
    'LLaVA-OV 72B': 'llava-onevision-72b',
  },
  stats: {
    pm: { name: 'Partial-match accuracy (PM)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = parseMdTables(md).find(
      (t) => /Model Family/i.test(t[0]?.[0] ?? '') && /EM/i.test(t[0]?.[2] ?? ''),
    );
    if (!tbl) throw new Error('hypo3d: results table not found');
    const rows: LeaderboardRow[] = [];
    let family = '';
    for (const r of tbl.slice(1)) {
      const f = (r[0] ?? '').trim();
      if (f) family = f;
      if (/human/i.test(family)) continue;
      let rawModel = (r[1] ?? '').trim();
      const em = num(r[2]);
      const pm = num(r[3]);
      if (!rawModel || em === undefined) continue;
      if (/^GPT-4o API/i.test(rawModel)) rawModel = 'GPT-4o (snapshot unspecified)';
      else if (/^Claude 3\.5 Sonnet API/i.test(rawModel)) rawModel = 'Claude 3.5 Sonnet (snapshot unspecified)';
      else rawModel = guardUndated(rawModel);
      rows.push({
        model: rawModel,
        ...(family ? { setting: family } : {}),
        score: em,
        ...(pm !== undefined ? { metrics: { pm } } : {}),
      });
    }
    if (rows.length < 12) throw new Error(`hypo3d: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
