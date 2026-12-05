import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { paperTables, grid, checked, uncertain } from '../lib/boards/arxiv-span-tables.ts';
const FEED = 'https://alignmmbench.github.io/';
const keys = ['description','recognition','counting','ocr','memory','knowledge','reasoning','chart','problem','commonsense','writing','coherence','inContext','alignment'];
const names = ['Description','Recognition','Counting','OCR','Memory','Knowledge','Reasoning','Chart','Problem solving','Commonsense','Writing','Coherence','In-context','Alignment'];
const board: Leaderboard = {
  benchmark: 'alignmmbench', url: FEED, feed: FEED,
  headline: 'Average score',
  terms: 'The authors publish this public results table. No robots rules restrict this page. Attribution remains with the authors.',
  parts: Object.fromEntries(keys.map((k,i) => [k, { name: names[i], unit: 'score' as const }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const table = paperTables(await fetchText(FEED)).map(grid).find(t => t[0]?.[0] === 'Models' && t[0]?.[3] === 'Avg');
    if (!table || table[1]?.[17] !== 'Align.') throw new Error('AlignMMBench table changed');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      if (r.length !== 18 || !r[3]) throw new Error('AlignMMBench columns changed');
      const score = Number(r[3]);
      const metrics: Record<string,number> = {};
      for (const [i,k] of keys.entries()) {
        if (r[i+4] === '-') continue;
        const value = Number(r[i+4]);
        if (!Number.isFinite(value)) throw new Error(`Invalid AlignMMBench ${k}`);
        metrics[k] = value;
      }
      const model = r[1] !== '-' ? `${r[0]}-${r[1]}` : uncertain(r[0]);
      rows.push({ model, score, metrics });
    }
    return checked(rows,5);
  },
};
export default board;
