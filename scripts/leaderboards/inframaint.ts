// Table 3 is the raw evaluation. The oracle in Table 10 sees privileged edit locations.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperTables, numberCell } from '../lib/boards/arxiv-throttled.ts';
const feed = 'https://arxiv.org/html/2612.20437';
const board: Leaderboard = {
  benchmark: 'inframaint',
  url: feed + '#S4.T3',
  feed,
  static: 'paper',
  terms: 'Liu et al. publish Tables 3, 8, 10 and 13 in the public arXiv HTML paper.',
  harnesses: 'system',
  parts: {
    bug: { name: 'Bug fixes' },
    perf: { name: 'Performance' },
    feat: { name: 'Features' },
  },
  stats: {
    patch: { name: 'Nonempty patch', unit: '%' },
    filePrecision: { name: 'File precision', unit: '%', better: 'higher' },
    fileRecall: { name: 'File recall', unit: '%', better: 'higher' },
    funcPrecision: { name: 'Function precision', unit: '%', better: 'higher' },
    funcRecall: { name: 'Function recall', unit: '%', better: 'higher' },
    totalTokens: { name: 'Mean effective tokens per task', unit: 'tokens', better: 'lower' },
    oracle: { name: 'Resolved with oracle edit locations', unit: '%', better: 'higher' },
  },
  async fetch() {
    const paper = (await paperTables(feed)).map(t => t.map(r => r.map(c => c.text)));
    const [raw, config, oracle, counts] = [paper[2], paper[7], paper[9], paper[12]];
    const header = 'Model|Agent|Overall|Bug|Perf.|Feat.|Patch||Prec.|Rec.|Prec.|Rec.||Tokens';
    if (raw?.[2]?.join('|') !== header || oracle?.[2]?.join('|') !== header ||
        raw.length !== 12 || raw.at(-1)?.[0] !== 'Mean' || config?.[0]?.[3] !== 'Effort' ||
        counts?.[1]?.[2] !== 'Res.' || counts[1][9] !== 'Res.') throw new Error('InfraMaint schema changed');
    const unique = new Set<string>();
    return raw.slice(3,-1).map((cells,i): LeaderboardRow => {
      const [model,harness] = cells, key = model + '/' + harness;
      const extra = [config[i+1], oracle[i+3], counts[i+2]];
      if (!model || !harness || unique.has(key) || extra.some(row => row[0] !== model || row[1] !== harness))
        throw new Error('InfraMaint configuration mismatch');
      unique.add(key);
      const [score,bug,perf,feat,patch,filePrecision,fileRecall,funcPrecision,funcRecall] =
        [2,3,4,5,6,8,9,10,11].map(j => numberCell(cells[j]));
      const assisted = numberCell(extra[1][2].split(' ')[0]);
      const agree = (rate: number, j: number) => Math.abs(rate - 100*numberCell(extra[2][j])/157) <= .05001;
      if (!agree(score,2) || !agree(assisted,9) || !/^\d+K$/.test(cells[13])) throw new Error('InfraMaint result mismatch');
      return { model, harness, setting: 'Raw · '+extra[0][3], score, trials: 1,
        metrics: { bug, perf, feat, patch, filePrecision, fileRecall, funcPrecision, funcRecall,
          totalTokens: numberCell(cells[13].slice(0,-1))*1000, oracle: assisted } };
    });
  },
};
export default board;
