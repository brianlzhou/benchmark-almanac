// LVLM-eHub: A Comprehensive Evaluation Benchmark for Large Vision-Language Models (arXiv:2306.09265).
// Reads the Multi-Modality-Arena leaderboard Markdown table from OpenGVLab/Multi-Modality-Arena README.md.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://raw.githubusercontent.com/OpenGVLab/Multi-Modality-Arena/main/README.md';

function parseMdLink(cell: string): { text: string; link?: string } {
  const clean = cell.replace(/\*\*/g, '').trim();
  const m = clean.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
  if (m) return { text: m[1].trim(), link: m[2].trim() };
  return { text: clean };
}

const board: Leaderboard = {
  benchmark: 'lvlm-ehub',
  url: 'https://github.com/OpenGVLab/Multi-Modality-Arena',
  feed: FEED,
  aliases: {
    'LLaVA-1.5': 'llava-v1-5-7b',
    'InstructBLIP': 'instructblip-vicuna-7b',
    'BLIP2': 'blip2-flan-t5-xl',
  },
  terms: 'OpenGVLab publishes the LVLM-eHub leaderboard at https://github.com/OpenGVLab/Multi-Modality-Arena.',
  headline: 'Composite LVLM-eHub score across six vision-language capability categories covering 47 public benchmarks.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const lines = md.split('\n');
    const start = lines.findIndex((l) => /\|\s*Rank\s*\|\s*Model\s*\|\s*Version\s*\|\s*Score\s*\|/i.test(l));
    if (start === -1) throw new Error('LVLM-eHub leaderboard table missing');
    const rows: LeaderboardRow[] = [];
    for (let i = start + 2; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line.startsWith('|')) break;
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.length < 4) continue;
      const { text: model, link } = parseMdLink(cells[1]);
      const version = cells[2].replace(/\*\*/g, '').trim();
      const score = num(cells[3].replace(/\*\*/g, ''));
      if (!model || score === undefined) continue;
      rows.push({
        model,
        score,
        setting: version && version.toLowerCase() !== model.toLowerCase() ? version : undefined,
        link,
      });
    }
    if (rows.length < 18) throw new Error(`LVLM-eHub expected at least 18 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
