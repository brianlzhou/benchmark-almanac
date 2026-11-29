// TouchStone: Evaluating Vision-Language Models by Language Models (arXiv:2308.16890).
// Reads the official leaderboard Markdown table from OFA-Sys/TouchStone README.md.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://raw.githubusercontent.com/OFA-Sys/TouchStone/main/README.md';

function parseMdLink(cell: string): { text: string; link?: string } {
  const clean = cell.replace(/\*\*/g, '').trim();
  const m = clean.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
  if (m) return { text: m[1].trim(), link: m[2].trim() };
  return { text: clean };
}

const board: Leaderboard = {
  benchmark: 'touchstone',
  url: 'https://github.com/OFA-Sys/TouchStone',
  feed: FEED,
  aliases: {
    'Qwen-VL': 'qwen-vl-chat',
  },
  terms: 'The Alibaba DAMO TouchStone authors publish the leaderboard at https://github.com/OFA-Sys/TouchStone.',
  headline: 'Overall GPT-4 judge score across 908 open-ended visual dialogue questions spanning five capability categories.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const lines = md.split('\n');
    const start = lines.findIndex((l) => /\|\s*Rank\s*\|\s*Model\s*\|\s*Score\s*\|/i.test(l));
    if (start === -1) throw new Error('TouchStone leaderboard table missing');
    const rows: LeaderboardRow[] = [];
    for (let i = start + 2; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line.startsWith('|')) break;
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.length < 3) continue;
      const { text: model, link } = parseMdLink(cells[1]);
      const score = num(cells[2].replace(/\*\*/g, ''));
      if (!model || score === undefined) continue;
      rows.push({ model, score, link });
    }
    if (rows.length < 8) throw new Error(`TouchStone expected at least 8 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
