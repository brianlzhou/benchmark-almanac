// VoxAnon evaluates speech anonymization privacy across gender, age, accent and pitch subgroups using Equal Error Rate (EER, %, higher means stronger anonymization privacy).
// Table 2 reports Overall EER and 12 demographic subgroup EERs for 3 VoicePrivacy anonymization systems (B3, B4 and B5) evaluated against 4 speaker-verification attackers (12 rows, skipping un-anonymized orig audio).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2610.13313';

const PARTS: [string, string, number][] = [
  ['male', 'Gender, Male', 3],
  ['female', 'Gender, Female', 4],
  ['age18_24', 'Age, 18 to 24', 6],
  ['age25_34', 'Age, 25 to 34', 7],
  ['age35_59', 'Age, 35 to 59', 8],
  ['age60Plus', 'Age, 60+', 9],
  ['accentUs', 'Accent, US', 11],
  ['accentEnglish', 'Accent, English', 12],
  ['accentIndian', 'Accent, Indian', 13],
  ['accentAustralian', 'Accent, Australian', 14],
  ['pitchLow', 'Pitch, Low', 16],
  ['pitchMid', 'Pitch, Mid', 17],
  ['pitchHigh', 'Pitch, High', 18],
];

const board: Leaderboard = {
  benchmark: 'voxanon',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.13313',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2610.13313 with robots.txt allowing HTML access.',
  parts: Object.fromEntries(PARTS.map(([k, name]) => [k, { name, unit: '%', better: 'higher' as const }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[1]?.[0] === 'Attacker' && g[1]?.[1] === 'Cond.' && g[1]?.[2] === 'EER');
    if (!t) throw new Error('VoxAnon Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const attacker = (r[0] ?? '').trim();
      const cond = (r[1] ?? '').trim();
      const score = num(r[2]);
      if (!attacker || !cond || /^orig$/i.test(cond) || score === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [k, , idx] of PARTS) {
        const v = num(r[idx]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({
        model: `VoicePrivacy ${cond}`,
        setting: `${attacker} attacker`,
        score,
        metrics,
      });
    }
    return checked(rows, 12);
  },
};

export default board;
