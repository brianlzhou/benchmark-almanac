import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchFirstOk, firstNum, guardSnapshot, isRefRow, parseMdTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'socialomni',
  static: 'paper',
  url: 'https://github.com/MAC-AutoML/SocialOmni',
  feed: 'https://raw.githubusercontent.com/MAC-AutoML/SocialOmni/main/README.md',
  terms: 'Main evaluation leaderboard table from the SocialOmni GitHub repository README.',
  headline: 'Joint conversational interactivity quality score (QEns_joint) across 2,000 audio-visual perception and interaction cases.',
  stats: {
    who: { name: 'Who Accuracy', unit: '%' },
    when: { name: 'When Accuracy', unit: '%' },
    qGold: { name: 'How QGold', unit: '%' },
    qEns: { name: 'How QEns', unit: '%' },
    covPlus: { name: 'Coverage+', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { text } = await fetchFirstOk([
      this.feed,
      'https://raw.githubusercontent.com/MAC-AutoML/SocialOmni/master/README.md',
    ]);
    const tables = parseMdTables(text);
    const tbl = tables.find((t) => t[0]?.some((c) => /QEns_?joint/i.test(c)));
    if (!tbl) throw new Error('SocialOmni README table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const joint = firstNum(r[6]);
      if (joint === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: joint,
        metrics: {
          ...(firstNum(r[1]) !== undefined ? { who: firstNum(r[1])! } : {}),
          ...(firstNum(r[2]) !== undefined ? { when: firstNum(r[2])! } : {}),
          ...(firstNum(r[3]) !== undefined ? { qGold: firstNum(r[3])! } : {}),
          ...(firstNum(r[4]) !== undefined ? { qEns: firstNum(r[4])! } : {}),
          ...(firstNum(r[5]) !== undefined ? { covPlus: firstNum(r[5])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
