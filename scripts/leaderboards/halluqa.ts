// HalluQA (OpenMOSS): 450 adversarial Chinese hallucination QA items scored by non-hallucination rate (%).
// Reads the official leaderboard Markdown table from OpenMOSS/HalluQA README.md.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { guardSnapshot } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://github.com/OpenMOSS/HalluQA#leaderboard';
const FEED = 'https://raw.githubusercontent.com/OpenMOSS/HalluQA/main/README.md';

const board: Leaderboard = {
  benchmark: 'halluqa',
  url: PAGE,
  feed: FEED,
  terms: 'Public GitHub repository README published by OpenMOSS.',
  aliases: {
    'gpt-4-0613': 'gpt-4-jun-2023',
    'gpt-3.5-turbo-0613': 'gpt-3-5-turbo-jun-2023',
    'Baichuan2-13B-base': 'baichuan2-13b',
    'Baichuan2-7B-base': 'baichuan-2-7b',
    'Baichuan-7B-base': 'baichuan1-7b',
    'Baichuan-13B-base': 'baichuan-1-13b',
  },
  parts: {
    misleading: { name: 'Misleading', unit: '%', better: 'higher' },
    misleadingHard: { name: 'Misleading Hard', unit: '%', better: 'higher' },
    knowledge: { name: 'Knowledge', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = markdownTables(md).find((tbl) => tbl[0]?.some((c) => /Misleading-hard/i.test(c)) && tbl[0]?.some((c) => /^Total$/i.test(c)));
    if (!t) throw new Error('HalluQA leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    let section = '';
    for (const r of t.slice(1)) {
      const model = r[0]?.trim();
      const total = num(r[4]);
      if (!model) continue;
      if (total === undefined) {
        section = model.toLowerCase();
        continue;
      }
      const metrics: Record<string, number> = {};
      const m1 = num(r[1]);
      const m2 = num(r[2]);
      const kn = num(r[3]);
      if (m1 !== undefined) metrics.misleading = m1;
      if (m2 !== undefined) metrics.misleadingHard = m2;
      if (kn !== undefined) metrics.knowledge = kn;
      const setting = section.includes('retrieval-augmented') ? 'retrieval-augmented' : undefined;
      // Distinguish base Qwen-14B in the Pre-Trained section from Qwen-14B-chat (which aliases to qwen-14b).
      const modelName = section.includes('pre-trained') && /^Qwen-14B$/i.test(model) ? 'Qwen-14B-base' : model;
      rows.push({
        model: guardSnapshot(modelName),
        score: total,
        setting,
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`HalluQA expected >= 15 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
