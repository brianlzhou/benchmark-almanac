// CS-Bench: comprehensive bilingual computer science benchmark spanning DSA, CO, CN, and OS.
// Reads the English detailed leaderboard Markdown table in github.com/csbench/csbench/README.md.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://csbench.github.io/#leaderboard';
const FEED = 'https://raw.githubusercontent.com/csbench/csbench/main/README.md';

const UNDATED_FAMILY = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]?turbo)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]0[- ]?flash|gemini[- ]?2[.]5[- ]?(?:pro|flash)|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2|mistral[- ]?large[- ]?2)$/i;

const board: Leaderboard = {
  benchmark: 'cs-bench',
  url: PAGE,
  feed: FEED,
  terms: 'Public leaderboard table published in the official CS-Bench GitHub repository (github.com/csbench/csbench).',
  aliases: {
    'Mistral-8×7B': 'mixtral-8x7b',
  },
  parts: {
    dsa: { name: 'Data Structures and Algorithms (DSA)', group: 'Subfield' },
    co: { name: 'Computer Organization (CO)', group: 'Subfield' },
    cn: { name: 'Computer Networks (CN)', group: 'Subfield' },
    os: { name: 'Operating Systems (OS)', group: 'Subfield' },
    knowledge: { name: 'Knowledge', group: 'Ability' },
    reasoning: { name: 'Reasoning', group: 'Ability' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const enSec = md.match(/## 🏆 Leaderboard on CS-Bench \(English\)[\s\S]*?(?=\n## 🏆 Leaderboard on CS-Bench \(Chinese\)|$)/)?.[0];
    if (!enSec) throw new Error('CS-Bench English leaderboard section not found in README');
    const rows: LeaderboardRow[] = [];
    for (const line of enSec.split(/\r?\n/)) {
      if (!line.startsWith('|')) continue;
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.length !== 16) continue;
      const rawName = cells[0].replace(/\*+/g, '').trim();
      if (!rawName || /^model$/i.test(rawName) || /^-+$/.test(rawName) || /^random$/i.test(rawName)) continue;
      if (cells.slice(1).some((c) => c === '')) continue;
      const nums = cells.slice(1).map((c) => Number(c));
      if (nums.some((n) => !Number.isFinite(n))) continue;
      // Columns: 1-3 DSA (Klg, Rng, Avg), 4-6 CO, 7-9 CN, 10-12 OS, 13-15 Overall (Klg, Rng, Avg)
      const model = UNDATED_FAMILY.test(rawName) ? `${rawName} (snapshot unspecified)` : rawName;
      rows.push({
        model,
        score: nums[14],
        metrics: {
          dsa: nums[2],
          co: nums[5],
          cn: nums[8],
          os: nums[11],
          knowledge: nums[12],
          reasoning: nums[13],
        },
      });
    }
    if (rows.length < 25) throw new Error(`CS-Bench English table returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
