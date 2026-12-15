// GRUtopia / GRBench (arXiv:2407.10943, Shanghai AI Laboratory / OpenRobotLab): Table 4 reports
// validation and test results on three embodied tasks (200 test episodes per task, 600 total) for
// three VLM baselines and five LLM agent baselines.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2407.10943';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'grutopia',
  url: `${FEED}#S4.T4`,
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Unweighted mean test-split success rate (%) across the three GRBench tasks: Object Loco-Navigation, Social Loco-Navigation and Loco-Manipulation (200 episodes each).',
  parts: {
    objectLocoNav: { name: 'Object Loco-Navigation', unit: '%', better: 'higher', group: 'Task' },
    socialLocoNav: { name: 'Social Loco-Navigation', unit: '%', better: 'higher', group: 'Task' },
    locoManipulation: { name: 'Loco-Manipulation', unit: '%', better: 'higher', group: 'Task' },
  },
  stats: {
    objectSpl: { name: 'Object Loco-Navigation SPL', unit: '%', better: 'higher' },
    socialSpl: { name: 'Social Loco-Navigation SPL', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const parts = html.split('id="S4.T4"');
    if (parts.length !== 2) throw new Error('GRUtopia Table 4 not found');
    const ts = paperTables(parts[1].split('</figure>')[0]);
    if (!ts.length) throw new Error('GRUtopia Table 4 parse failed');
    const g = grid(ts[0]);
    if (g.length !== 19 || g[1].join('|') !== 'Split|Method|Method|PL|SR|SPL|RT|PL|SR|SPL|ECR|RT|PL|SR|SCR|RT') {
      throw new Error(`GRUtopia Table 4 shape changed: rows=${g.length}, hdr=${g[1]?.join('|')}`);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of g.slice(2)) {
      if (r[0].trim() !== 'test') continue;
      const kind = r[1].trim();
      const rawModel = r[2].replace(/\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]/g, '').trim();
      const setting = kind === 'VLM' ? 'VLM baseline' : kind === 'LLM' ? 'LLM agent' : kind;
      const objectLocoNav = numberCell(r[4]);
      const objectSpl = numberCell(r[5]);
      const socialLocoNav = numberCell(r[8]);
      const socialSpl = numberCell(r[9]);
      const locoManipulation = numberCell(r[13]);
      rows.push({
        model: rawModel,
        setting,
        score: r2((objectLocoNav + socialLocoNav + locoManipulation) / 3),
        metrics: { objectLocoNav, socialLocoNav, locoManipulation, objectSpl, socialSpl },
      });
    }
    return checked(rows, 8);
  },
};

export default board;
