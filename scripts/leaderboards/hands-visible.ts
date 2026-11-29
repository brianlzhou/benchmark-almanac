// Hands Visible (referee-lab), read from the official GitHub README standings table.
// Headline score is clip-level accuracy (%). Keeps reported parameter counts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const SITE = 'https://github.com/publu/referee-lab';
const FEED = 'https://raw.githubusercontent.com/publu/referee-lab/main/README.md';

function parseParamsBillions(raw: string): number | undefined {
  const m = raw.match(/([\d.]+)\s*([BM])\b/i);
  if (!m) return undefined;
  const v = Number(m[1]);
  if (!Number.isFinite(v)) return undefined;
  return m[2].toUpperCase() === 'B' ? v : Math.round((v / 1000) * 10000) / 10000;
}

const clean = (s: string) => text(s.replace(/[*`]/g, '')).trim();

const board: Leaderboard = {
  benchmark: 'hands-visible',
  url: SITE,
  feed: FEED,
  terms: 'Public referee-lab GitHub repository standings. The almanac credits and links github.com/publu/referee-lab.',
  aliases: {
    'gemma3:27b': 'gemma-3-27b',
    'qwen2.5vl:72b': 'qwen2-5-vl-72b',
    'qwen2.5vl:32b': 'qwen2-5-vl-32b',
    'qwen2.5vl:7b': 'qwen2-5-vl-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const section = md.match(/##\s+The standings[^\n]*\n([\s\S]*?)(?:\n##\s|$)/i);
    if (!section) throw new Error('referee-lab standings section missing');
    const dateMatch = section[0].match(/\((\d{4}-\d{2}-\d{2})\)/);
    const date = dateMatch ? dateMatch[1] : undefined;

    const lines = section[1].split(/\r?\n/).filter((l) => l.trim().startsWith('|'));
    if (lines.length < 3) throw new Error('referee-lab standings table missing');

    const rows: LeaderboardRow[] = [];
    for (const line of lines.slice(2)) {
      const cells = line.split('|').slice(1, -1).map(clean);
      if (cells.length < 3) continue;
      const rawModel = cells[0];
      const acc = cells[2].match(/([\d.]+)%/);
      if (!rawModel || !acc) continue;
      const score = Number(acc[1]);
      if (!Number.isFinite(score)) continue;
      const params = parseParamsBillions(cells[1]);
      let model = rawModel;
      let setting: string | undefined;
      if (/cross-video split/i.test(rawModel)) {
        model = 'referee-lab student';
        setting = 'Cross-video split';
      } else if (/^referee-lab student\b/i.test(rawModel)) {
        model = 'referee-lab student';
        setting = 'v1 domain';
      }
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        ...(date ? { date } : {}),
        ...(params != null ? { params } : {}),
        score,
      });
    }
    if (!rows.length) throw new Error('hands-visible parsed 0 rows');
    return rows;
  },
};

export default board;
