import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

// Exact model identifiers verified from Table 5 of arXiv:2609.16251
const MODEL_MAP: Record<string, string> = {
  'GPT5.4 (CUA)': 'GPT-5.4',
  'Opus4.8 (CUA)': 'Claude Opus 4.8',
  'OpenCUA': 'OpenCUA-72B',
  'Holo 3.1': 'Holo-3.1-35B-A3B',
  'Qwen3.6': 'Qwen3.6-35B-A3B',
  'MiniMax M3': 'MiniMax-M3',
};

const board: Leaderboard = {
  benchmark: 'cadworld',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.16251',
  feed: 'https://arxiv.org/html/2609.16251',
  terms: 'Tables 3 and 9 from the CADWorld paper (arXiv:2609.16251, CC BY 4.0).',
  headline: 'Task success rate across 200 long-horizon FreeCAD mechanical design tasks.',
  stats: {
    shortAvgSteps: { name: 'Mean steps on 10 short tasks', unit: 'count' },
    shortMedianSteps: { name: 'Median steps on 10 short tasks', unit: 'count' },
    shortAvgTime: { name: 'Mean time on 10 short tasks', unit: 'seconds' },
    shortMedianTime: { name: 'Median time on 10 short tasks', unit: 'seconds' },
    finishRate: { name: 'Finish Rate', unit: '%' },
    avgActions: { name: 'Average Actions per Task', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.16251');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Success Rate/i.test(t.caption));
    if (!tbl) throw new Error('CADWorld Table 3 not found');
    const short = tables.find(t => /^Table 9: Performance and step distribution on the 10 short diagnostic tasks/.test(t.caption));
    if (short?.rows[0]?.slice(2).join('|') !== 'Avg. steps|Median steps|Avg. time (s)|Median time (s)' ||
        tbl.rows[0]?.[5] !== 'Avg. Cost ↓') throw new Error('CADWorld time or cost columns changed');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const succ = firstNum(r[1]);
      const fin = firstNum(r[2]);
      const acts = firstNum(r[8]);
      if (succ === undefined) continue;
      const diagnostic = short.rows.filter(row => row[0] === name);
      if (diagnostic.length !== 1 || diagnostic[0].length !== 6 ||
          !diagnostic[0].slice(2).every(v => /^\d+(\.\d+)?$/.test(v))) throw new Error('Missing CADWorld diagnostic row for ' + name);
      const [, , shortAvgSteps, shortMedianSteps, shortAvgTime, shortMedianTime] = diagnostic[0].map(Number);
      rows.push({
        // Table 3's all-task USD mean is missing for four models. Never reconstruct those costs.
        ...(/^\d+(\.\d+)?$/.test(r[5]) ? { cost: Number(r[5]) } : {}),
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: succ,
        metrics: {
          shortAvgSteps, shortMedianSteps, shortAvgTime, shortMedianTime,
          ...(fin !== undefined ? { finishRate: fin } : {}),
          ...(acts !== undefined ? { avgActions: acts } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
