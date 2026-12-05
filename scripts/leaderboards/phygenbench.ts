// Use the official repository's Average, not an average reconstructed from category scores.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
const FEED = 'https://raw.githubusercontent.com/OpenGVLab/PhyGenBench/main/README.md';
const board: Leaderboard = {
  benchmark: 'phygenbench',
  url: 'https://github.com/OpenGVLab/PhyGenBench#-benchmarking-performance',
  feed: FEED,
  headline: 'PhyGenEval average (0 to 1)',
  terms: 'The authors publish this results table in their public repository. Robots rules allow the raw file. Attribution remains with the authors.',
  parts: Object.fromEntries(['Mechanics','Optics','Thermal','Material','Human'].map(name => [name.toLowerCase(), { name, unit: 'score' as const }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const source = await fetchText(FEED);
    const lines = source.split(/\r?\n/);
    const at = lines.findIndex(l => /^\| Model\s*\| Size\s*\| Mechanics/.test(l));
    if (at < 0 || !lines[at].includes('Average(↑)')) throw new Error('PhyGenBench table changed');
    const rows: LeaderboardRow[] = [];
    for (const line of lines.slice(at + 2)) {
      if (!line.startsWith('|')) break;
      const r = line.split('|').slice(1,-1).map(c => c.replace(/\*/g,'').trim());
      if (r.length !== 8) throw new Error('PhyGenBench columns changed');
      const values = r.slice(2).map(Number);
      if (values.some(n => !Number.isFinite(n) || n < 0 || n > 1)) throw new Error('Invalid PhyGenBench score');
      // Product versions are unspecified for Pika, Gen-3 and Kling in the source.
      const model = r[0] === 'CogVideoX' ? `${r[0]}-${r[1]}` : /^(?:Pika|Gen-3|Kling)$/.test(r[0]) ? `${r[0]} (snapshot unspecified)` : r[0];
      rows.push({ model, score: values[4], metrics: { mechanics: values[0], optics: values[1], thermal: values[2], material: values[3], human: values[5] } });
    }
    return checked(rows,8);
  },
};
export default board;
