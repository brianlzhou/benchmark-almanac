// LiveDeckBench / Code2LiveDeck (arXiv:2612.11425, Nanjing University, SenseTime and CUHK):
// 80 presentation-generation requests across 20 scenarios, scored on static content/visual quality
// and dynamic entry/behavior execution inside a live browser.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2612.11425';

const board: Leaderboard = {
  benchmark: 'livedeckbench',
  url: `${FEED}#S5.T1`,
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  parts: {
    content: { name: 'Content', unit: 'score', better: 'higher', group: 'Static' },
    visual: { name: 'Visual', unit: 'score', better: 'higher', group: 'Static' },
    entry: { name: 'Entry', unit: 'score', better: 'higher', group: 'Dynamic' },
    behavior: { name: 'Behavior', unit: 'score', better: 'higher', group: 'Dynamic' },
  },
  stats: {
    turns: { name: 'Mean authoring turns', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const parts = html.split('id="S5.T1"');
    if (parts.length !== 2) throw new Error('LiveDeckBench Table 1 not found');
    const ts = paperTables(parts[1].split('</figure>')[0]);
    if (!ts.length) throw new Error('LiveDeckBench Table 1 parse failed');
    const g = grid(ts[0]);
    if (g.length !== 19 || !g[1].slice(0, 6).join('|').startsWith('Model|Content|Visual|Entry|Behavior|Turns')) {
      throw new Error(`LiveDeckBench Table 1 shape changed: rows=${g.length}, hdr=${g[1]?.join('|')}`);
    }

    const rows: LeaderboardRow[] = [];
    let group: 'proprietary' | 'open' | 'ours' = 'proprietary';
    for (const r of g.slice(2)) {
      const label = r[0].trim();
      if (label === 'Proprietary models') { group = 'proprietary'; continue; }
      if (label === 'Open weight models') { group = 'open'; continue; }
      if (label === 'Ours (Qwen3.5-9B)') { group = 'ours'; continue; }
      const model = group === 'ours' ? `Qwen3.5-9B ${label}` : label;
      const content = numberCell(r[1]);
      const visual = numberCell(r[2]);
      const entry = numberCell(r[3]);
      const behavior = numberCell(r[4]);
      const turns = numberCell(r[5]);
      const score = numberCell(r[6]);
      rows.push({
        model,
        score,
        open: group === 'open' ? true : group === 'proprietary' ? false : undefined,
        metrics: { content, visual, entry, behavior, turns },
      });
    }
    return checked(rows, 14);
  },
};

export default board;
