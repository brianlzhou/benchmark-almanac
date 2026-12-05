import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
const feed = 'https://arxiv.org/html/2406.07835';
export default {
  benchmark: 'sciriff', url: feed, feed, static: 'paper', terms: PAPER_TERMS,
  parts: { bioasq: 'BioASQ', bior: 'BioRED', discmt: 'Discourse classification', ei: 'Evidence inference', mc: 'Multicite', mup: 'MuP', scierc: 'SciERC' },
  stats: { qasperAnswer: { name: 'Qasper answer', unit: 'score', better: 'higher' }, qasperEvidence: { name: 'Qasper evidence', unit: 'score', better: 'higher' }, scifactLabel: { name: 'SciFact label', unit: 'score', better: 'higher' }, scifactEvidence: { name: 'SciFact evidence', unit: 'score', better: 'higher' } },
  async fetch() {
    const ts = paperTables(await paperHtml(feed)).map(grid).filter(t => t[0]?.[0] === 'Model' && t[0]?.includes('BioASQ') && t[0]?.at(-1) === 'Avg.');
    if (ts.length !== 1) throw new Error('SciRIFF main results table changed');
    let model = '';
    const rows: LeaderboardRow[] = [];
    for (const r of ts[0].slice(1)) {
      if (r[0]) model = r[0];
      if (!model || !/^\d+(\.\d+)?$/.test(r[11] ?? '')) continue;
      // A model trained on SciRIFF is not the unmodified base checkpoint.
      const name = r[1] === '-' ? model : `${model} (trained on ${r[1]})`;
      const metrics: Record<string, number> = Object.fromEntries(['bioasq', 'bior', 'discmt', 'ei', 'mc', 'mup'].map((k, i) => [k, numberCell(r[i + 2])]));
      metrics.scierc = numberCell(r[9]);
      for (const [col, keys] of [[8, ['qasperAnswer', 'qasperEvidence']], [10, ['scifactLabel', 'scifactEvidence']]] as const) {
        const vals = r[col].split(/\s*\/\s*/);
        if (vals.length === 2) keys.forEach((k, i) => { metrics[k] = numberCell(vals[i]); });
      }
      rows.push({ model: name, score: numberCell(r[11]), metrics });
    }
    return checked(rows, 20);
  },
} satisfies Leaderboard;
