import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

const modes = new Map([
  ['AX-tree', 'axTree'], ['SoM', 'som'], ['Browser-Use', 'browserUse'], ['Pixel', 'pixel'], ['Native Pixel', 'nativePixel'],
]);
const board: Leaderboard = {
  benchmark: 'componentbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.18307',
  feed: 'https://arxiv.org/html/2608.18307',
  terms: 'Tables 1, 8, and 15 from the ComponentBench paper (arXiv:2608.18307, CC BY 4.0).',
  headline: 'ComponentBench-Full pass rate under coordinate-only Pixel control across 2,910 web component tasks, with Set-of-Marks, AX-tree, and Browser-Use modes in stats.',
  stats: {
    ...Object.fromEntries(Array.from(modes).flatMap(([mode, key]) => [
      [key + 'AgentTime', { name: mode + ' mean agent time', unit: 'seconds', note: 'Wall time on tasks solved in this mode.' }],
      [key + 'MedianAgentTime', { name: mode + ' median agent time', unit: 'seconds', note: 'Wall time on tasks solved in this mode.' }],
    ])),
    pixelRepeat: { name: 'Pixel repeated-run pass rate', unit: '%', note: 'Mean over two runs on the 278-task stability subset.' },
    browserUseRepeat: { name: 'Browser-Use repeated-run pass rate', unit: '%', note: 'Mean over two runs on the 278-task stability subset.' },
    browserUse: { name: 'Browser-Use Pass Rate', unit: '%', better: 'higher' },
    axTree: { name: 'AX-Tree Pass Rate', unit: '%', better: 'higher' },
    som: { name: 'Set-of-Marks Pass Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.18307');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /ComponentBench-Full pass rates/i.test(t.caption));
    if (!tbl) throw new Error('ComponentBench Table 1 not found');
    const times = tables.find(t => /^Table 8: Full time efficiency/.test(t.caption));
    const repeat = tables.find(t => /^Table 15: Repeated-run stability on the 278-task subset/.test(t.caption));
    if (times?.rows[0]?.join('|') !== 'Model|Mode|Human|Agent|Ratio|Med. Agent' ||
        repeat?.rows[0]?.[6] !== '95% CI' || repeat.rows[0][2] !== 'Mean pass (%)') throw new Error('ComponentBench diagnostics changed');
    const extras = new Map<string, Record<string, number>>();
    let current = '';
    for (const [model, mode, , mean, , median] of times.rows.slice(1)) {
      // Table 8 leaves the model blank for subsequent modes within each block.
      if (model) current = model;
      const key = modes.get(mode);
      const values = extras.get(current) ?? {};
      if (!current || !key || (key + 'AgentTime') in values ||
          ![mean, median].every(v => /^\d+(\.\d+)?s$/.test(v))) throw new Error('Invalid agent times');
      values[key + 'AgentTime'] = parseFloat(mean);
      values[key + 'MedianAgentTime'] = parseFloat(median);
      extras.set(current, values);
    }
    for (const [name, mode, pass, , , , interval] of repeat.rows.slice(1)) {
      const values = extras.get(name);
      const key = modes.get(mode);
      const ci = /^\[([\d.]+),\s*([\d.]+)\]$/.exec(interval);
      if (!values || !['Pixel', 'Browser-Use'].includes(mode) || !key || (key + 'Repeat') in values ||
          !ci || !(+ci[1] <= +pass && +pass <= +ci[2])) throw new Error('Invalid repeat subset interval');
      // These bounds belong to the two-run mean on the subset, never the 2,910-task score.
      values[key + 'Repeat'] = Number(pass);
      values[key + 'RepeatLow'] = Number(ci[1]);
      values[key + 'RepeatHigh'] = Number(ci[2]);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const pixel = firstNum(r[4]);
      if (pixel === undefined) continue;
      const browserUse = firstNum(r[1]);
      const axTree = firstNum(r[2]);
      const som = firstNum(r[3]);
      rows.push({
        model: guardSnapshot(name),
        score: pixel,
        metrics: {
          ...extras.get(name),
          ...(browserUse !== undefined ? { browserUse } : {}),
          ...(axTree !== undefined ? { axTree } : {}),
          ...(som !== undefined ? { som } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
