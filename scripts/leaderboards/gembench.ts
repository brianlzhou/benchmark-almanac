// GemBench evaluates vision-language robotic manipulation policies across four generalization levels in RLBench.
// Table III of arXiv:2410.01345 reports success rates (%) across L1 through L4 for 6 manipulation policies.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, flatPaperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2410.01345';
const round2 = (v: number) => Math.round(v * 100) / 100;

const leadingNum = (s: string) => {
  const m = s.match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : Number.NaN;
};

// Nested cells in Tables X and XII place 'Open' over a task variation.
const variations = [
  ['l1OpenBox0', 1, 'Open Box+0'],
  ['l1OpenDoor0', 1, 'Open Door+0'],
  ['l1OpenDrawer0', 1, 'Open Drawer+0'],
  ['l1OpenDrawer2', 1, 'Open Drawer+2'],
  ['l3OpenDoor20', 3, 'Open Door2+0'],
  ['l3OpenBox20', 3, 'Open Box2+0'],
  ['l3OpenDrawer20', 3, 'Open Drawer2+0'],
  ['l3OpenDrawer30', 3, 'Open Drawer3+0'],
  ['l3OpenFridge0', 3, 'Open Fridge+0'],
  ['l3OpenMicrowave0', 3, 'Open Microwave+0'],
  ['l3OpenDrawer1', 3, 'Open Drawer+1'],
] as const;

const board: Leaderboard = {
  benchmark: 'gembench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2410.01345',
  feed,
  terms: 'The authors publish Tables III, X and XII on arXiv. https://arxiv.org/abs/2410.01345',
  parts: {
    ...Object.fromEntries(variations.map(([key, level, name]) => [key, {
      name, group: 'Level ' + level + ' task variation', unit: '%', better: 'higher' as const,
      note: 'Appendix task success rate with reported spread across five seeds. The level score comes from Table III.',
    }])),
    l1: { name: 'Level 1 (Novel placements)', group: 'Generalization level' },
    l2: { name: 'Level 2 (Novel rigid objects)', group: 'Generalization level' },
    l3: { name: 'Level 3 (Novel articulated objects)', group: 'Generalization level' },
    l4: { name: 'Level 4 (Long-horizon tasks)', group: 'Generalization level' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t2 = tables.find((t) =>
      t[0]?.includes('Method') &&
      t[0]?.includes('L1') &&
      t[0]?.includes('L2') &&
      t[0]?.includes('L3') &&
      t[0]?.includes('L4'),
    );
    if (!t2) throw new Error('Missing GemBench Table III');

    const appendix = flatPaperTables(html).map(grid);
    const level1 = appendix.find((g) => g[0]?.includes('Open Box+0') && g[0].includes('Open Door+0'));
    const level3 = appendix.find((g) => g[0]?.includes('Open Box2+0') && g[0].includes('Open Door2+0'));
    if (!level1 || !level3) throw new Error('GemBench: missing task tables');
    // Never replace a Table III score with a per-task result or an appendix average.
    function taskResults(model: string) {
      const metrics: Record<string, number> = {};
      for (const [key, level, name] of variations) {
        const panel = level === 1 ? level1! : level3!;
        const headers = panel.filter((r) => r[0] === 'Method' && r.includes(name));
        if (headers.length !== 1) throw new Error('GemBench: ambiguous task ' + name);
        const start = panel.indexOf(headers[0]) + 1;
        const column = headers[0].indexOf(name);
        const matches = panel.slice(start, start + 6).filter((r) =>
          r[0].replace(/\s*(?:\[\s*\d+\s*\]|\(ours\))$/, '') === model);
        const value = matches[0]?.[column]?.match(/^(\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)$/);
        if (matches.length !== 1 || !value) throw new Error('GemBench: check ' + model + ' on ' + name);
        metrics[key] = Number(value[1]);
        metrics[key + 'Std'] = Number(value[2]);
      }
      return metrics;
    }
    const rows: LeaderboardRow[] = [];
    for (const cells of t2.slice(1)) {
      const model = (cells[0] ?? '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
      if (!model || cells.length < 5) continue;
      const vals = [1, 2, 3, 4].map((i) => leadingNum(cells[i] ?? ''));
      if (vals.some((v) => !Number.isFinite(v))) continue;
      rows.push({
        model,
        score: round2(vals.reduce((a, b) => a + b, 0) / vals.length),
        metrics: { ...taskResults(model), l1: vals[0], l2: vals[1], l3: vals[2], l4: vals[3] },
      });
    }
    return checked(rows, 6);
  },
};

export default board;
