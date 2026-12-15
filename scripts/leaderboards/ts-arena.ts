// The paper prints Elo as a rating followed by negative and positive offsets.
// Read the guarded HTML grids again and check the model on every reordered row.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';

type Column = number | [number, 1, 'eloLow' | 'eloHigh' | 'std'];
type Source = {
  anchor: string;
  digest: string;
  figureDigest: string;
  model: number;
  rows: number[];
  metrics: Record<string, Column>;
};
type Block = Source & { score: Column; low: Column; high: Column; setting: string; supplements: Source[] };
type Paper = Pick<Leaderboard, 'benchmark' | 'terms' | 'parts' | 'stats' | 'headline'> & { paper: string; blocks: Block[] };

function valueAt(row: string[], field: Column): number {
  const [c, , detail] = typeof field === 'number' ? [field] : field;
  const s = row[c].normalize('NFKC').trim();
  if (c === 1 && /^\d+$/.test(s) && !detail) return Number(s);
  if (c >= 2 && c % 2 === 0) {
    const m = /^(\d+)\s*-\s*(\d+)\s*\+\s*(\d+)$/.exec(s);
    if (m) {
      if (!detail) return Number(m[1]);
      if (detail === 'eloLow') return Number(m[1]) - Number(m[2]);
      if (detail === 'eloHigh') return Number(m[1]) + Number(m[3]);
    }
  } else if (c >= 3) {
    const m = /^(\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)$/.exec(s);
    if (m && (!detail || detail === 'std')) return Number(detail ? m[2] : m[1]);
  }
  throw Error('Unexpected TS-Arena statistic: ' + s);
}

function forecastPaper({ paper, blocks, ...rest }: Paper): Leaderboard {
  const feed = 'https://arxiv.org/html/' + paper;
  return {
    ...rest,
    static: 'paper',
    url: 'https://arxiv.org/abs/' + paper,
    feed,
    async fetch() {
      const tables = publishedTables(await paperHtml(feed));
      const grid = (s: Source) => {
        const found = tables.filter(
          (t) => t.anchor === s.anchor && t.digest === s.digest && t.figureDigest === s.figureDigest,
        );
        if (found.length !== 1) throw Error('Changed TS-Arena table: ' + s.anchor);
        return found[0].rows;
      };
      const seen = new Set<string>();
      return blocks.flatMap((b) => {
        const main = grid(b);
        const all = [b, ...b.supplements].map((s) => ({ s, data: grid(s) }));
        return b.rows.map((j, i): LeaderboardRow => {
          const row = main[j],
            model = row[b.model];
          if (!model || seen.has(model)) throw Error('Missing or repeated forecaster');
          seen.add(model);
          const metrics: Record<string, number> = {};
          for (const { s, data } of all) {
            const r = data[s.rows[i]];
            if (r?.[s.model] !== model) throw Error('Forecaster mismatch in ' + s.anchor);
            for (const [k, f] of Object.entries(s.metrics)) {
              if (k in metrics) throw Error('Duplicate statistic ' + k);
              metrics[k] = valueAt(r, f);
            }
          }
          return {
            model,
            setting: b.setting,
            score: valueAt(row, b.score),
            low: valueAt(row, b.low),
            high: valueAt(row, b.high),
            metrics,
          };
        });
      });
    },
  };
}

export default forecastPaper({
  benchmark: 'ts-arena',
  paper: '2512.20761',
  terms: 'Results from Table 3, Table 4, Table 5, Table 6, Table 7, Table 8 of arXiv:2512.20761. The paper lists CC BY 4.0.',
  headline:
    'Table 3 gives global Elo for the 2025 backtest on 14 energy forecasting challenges. Models enter after release. The paper reports 95% intervals from 500 random replays and mean absolute scaled error (MASE) with its standard deviation.',
  parts: {
    challenge2c4: { name: '15 min, 24 h horizon', unit: 'elo', better: 'higher', group: 'Horizon' },
    challenge2c6: { name: '1 h, 72 h horizon', unit: 'elo', better: 'higher', group: 'Horizon' },
    challenge3c2: { name: 'SMARD 15 min, 24 h | price', unit: 'elo', better: 'higher', group: 'Challenge' },
    challenge3c4: { name: 'SMARD 15 min, 24 h | generation', unit: 'elo', better: 'higher', group: 'Challenge' },
    challenge3c6: { name: 'SMARD 15 min, 24 h | consumption', unit: 'elo', better: 'higher', group: 'Challenge' },
    challenge4c2: { name: 'SMARD 1 h, 72 h | price', unit: 'elo', better: 'higher', group: 'Challenge' },
    challenge4c4: { name: 'SMARD 1 h, 72 h | generation', unit: 'elo', better: 'higher', group: 'Challenge' },
    challenge4c6: { name: 'SMARD 1 h, 72 h | consumption', unit: 'elo', better: 'higher', group: 'Challenge' },
    challenge5c2: { name: 'gridstatus 15 min, 24 h | generation', unit: 'elo', better: 'higher', group: 'Challenge' },
    challenge5c4: { name: 'gridstatus 15 min, 24 h | price', unit: 'elo', better: 'higher', group: 'Challenge' },
    challenge5c6: { name: 'gridstatus 15 min, 24 h | consumption', unit: 'elo', better: 'higher', group: 'Challenge' },
    challenge6c2: { name: 'gridstatus 1 h, 72 h | generation', unit: 'elo', better: 'higher', group: 'Challenge' },
    challenge6c4: { name: 'gridstatus 1 h, 72 h | price', unit: 'elo', better: 'higher', group: 'Challenge' },
    challenge6c6: { name: 'gridstatus 1 h, 72 h | consumption', unit: 'elo', better: 'higher', group: 'Challenge' },
    challenge7c2: { name: 'FINGRID | 15 min, 24 h', unit: 'elo', better: 'higher', group: 'Challenge' },
    challenge7c4: { name: 'FINGRID | 1 h, 72 h', unit: 'elo', better: 'higher', group: 'Challenge' },
  },
  stats: {
    mase: { name: 'Global mean absolute scaled error', unit: 'score', better: 'lower' },
    maseStd: { name: 'Global MASE standard deviation', unit: 'score' },
    rounds: { name: 'Rounds entered', unit: 'count' },
    challenge2c4Low: { name: '15 min, 24 h horizon 95% interval low', unit: 'elo' },
    challenge2c4High: { name: '15 min, 24 h horizon 95% interval high', unit: 'elo' },
    challenge2c4Mase: { name: '15 min, 24 h horizon MASE', unit: 'score', better: 'lower' },
    challenge2c4MaseStd: { name: '15 min, 24 h horizon MASE standard deviation', unit: 'score' },
    challenge2c6Low: { name: '1 h, 72 h horizon 95% interval low', unit: 'elo' },
    challenge2c6High: { name: '1 h, 72 h horizon 95% interval high', unit: 'elo' },
    challenge2c6Mase: { name: '1 h, 72 h horizon MASE', unit: 'score', better: 'lower' },
    challenge2c6MaseStd: { name: '1 h, 72 h horizon MASE standard deviation', unit: 'score' },
    rounds3: { name: 'SMARD 15 min, 24 h rounds', unit: 'count' },
    challenge3c2Low: { name: 'SMARD 15 min, 24 h | price 95% interval low', unit: 'elo' },
    challenge3c2High: { name: 'SMARD 15 min, 24 h | price 95% interval high', unit: 'elo' },
    challenge3c2Mase: { name: 'SMARD 15 min, 24 h | price MASE', unit: 'score', better: 'lower' },
    challenge3c2MaseStd: { name: 'SMARD 15 min, 24 h | price MASE standard deviation', unit: 'score' },
    challenge3c4Low: { name: 'SMARD 15 min, 24 h | generation 95% interval low', unit: 'elo' },
    challenge3c4High: { name: 'SMARD 15 min, 24 h | generation 95% interval high', unit: 'elo' },
    challenge3c4Mase: { name: 'SMARD 15 min, 24 h | generation MASE', unit: 'score', better: 'lower' },
    challenge3c4MaseStd: { name: 'SMARD 15 min, 24 h | generation MASE standard deviation', unit: 'score' },
    challenge3c6Low: { name: 'SMARD 15 min, 24 h | consumption 95% interval low', unit: 'elo' },
    challenge3c6High: { name: 'SMARD 15 min, 24 h | consumption 95% interval high', unit: 'elo' },
    challenge3c6Mase: { name: 'SMARD 15 min, 24 h | consumption MASE', unit: 'score', better: 'lower' },
    challenge3c6MaseStd: { name: 'SMARD 15 min, 24 h | consumption MASE standard deviation', unit: 'score' },
    rounds4: { name: 'SMARD 1 h, 72 h rounds', unit: 'count' },
    challenge4c2Low: { name: 'SMARD 1 h, 72 h | price 95% interval low', unit: 'elo' },
    challenge4c2High: { name: 'SMARD 1 h, 72 h | price 95% interval high', unit: 'elo' },
    challenge4c2Mase: { name: 'SMARD 1 h, 72 h | price MASE', unit: 'score', better: 'lower' },
    challenge4c2MaseStd: { name: 'SMARD 1 h, 72 h | price MASE standard deviation', unit: 'score' },
    challenge4c4Low: { name: 'SMARD 1 h, 72 h | generation 95% interval low', unit: 'elo' },
    challenge4c4High: { name: 'SMARD 1 h, 72 h | generation 95% interval high', unit: 'elo' },
    challenge4c4Mase: { name: 'SMARD 1 h, 72 h | generation MASE', unit: 'score', better: 'lower' },
    challenge4c4MaseStd: { name: 'SMARD 1 h, 72 h | generation MASE standard deviation', unit: 'score' },
    challenge4c6Low: { name: 'SMARD 1 h, 72 h | consumption 95% interval low', unit: 'elo' },
    challenge4c6High: { name: 'SMARD 1 h, 72 h | consumption 95% interval high', unit: 'elo' },
    challenge4c6Mase: { name: 'SMARD 1 h, 72 h | consumption MASE', unit: 'score', better: 'lower' },
    challenge4c6MaseStd: { name: 'SMARD 1 h, 72 h | consumption MASE standard deviation', unit: 'score' },
    rounds5: { name: 'gridstatus 15 min, 24 h rounds', unit: 'count' },
    challenge5c2Low: { name: 'gridstatus 15 min, 24 h | generation 95% interval low', unit: 'elo' },
    challenge5c2High: { name: 'gridstatus 15 min, 24 h | generation 95% interval high', unit: 'elo' },
    challenge5c2Mase: { name: 'gridstatus 15 min, 24 h | generation MASE', unit: 'score', better: 'lower' },
    challenge5c2MaseStd: { name: 'gridstatus 15 min, 24 h | generation MASE standard deviation', unit: 'score' },
    challenge5c4Low: { name: 'gridstatus 15 min, 24 h | price 95% interval low', unit: 'elo' },
    challenge5c4High: { name: 'gridstatus 15 min, 24 h | price 95% interval high', unit: 'elo' },
    challenge5c4Mase: { name: 'gridstatus 15 min, 24 h | price MASE', unit: 'score', better: 'lower' },
    challenge5c4MaseStd: { name: 'gridstatus 15 min, 24 h | price MASE standard deviation', unit: 'score' },
    challenge5c6Low: { name: 'gridstatus 15 min, 24 h | consumption 95% interval low', unit: 'elo' },
    challenge5c6High: { name: 'gridstatus 15 min, 24 h | consumption 95% interval high', unit: 'elo' },
    challenge5c6Mase: { name: 'gridstatus 15 min, 24 h | consumption MASE', unit: 'score', better: 'lower' },
    challenge5c6MaseStd: { name: 'gridstatus 15 min, 24 h | consumption MASE standard deviation', unit: 'score' },
    rounds6: { name: 'gridstatus 1 h, 72 h rounds', unit: 'count' },
    challenge6c2Low: { name: 'gridstatus 1 h, 72 h | generation 95% interval low', unit: 'elo' },
    challenge6c2High: { name: 'gridstatus 1 h, 72 h | generation 95% interval high', unit: 'elo' },
    challenge6c2Mase: { name: 'gridstatus 1 h, 72 h | generation MASE', unit: 'score', better: 'lower' },
    challenge6c2MaseStd: { name: 'gridstatus 1 h, 72 h | generation MASE standard deviation', unit: 'score' },
    challenge6c4Low: { name: 'gridstatus 1 h, 72 h | price 95% interval low', unit: 'elo' },
    challenge6c4High: { name: 'gridstatus 1 h, 72 h | price 95% interval high', unit: 'elo' },
    challenge6c4Mase: { name: 'gridstatus 1 h, 72 h | price MASE', unit: 'score', better: 'lower' },
    challenge6c4MaseStd: { name: 'gridstatus 1 h, 72 h | price MASE standard deviation', unit: 'score' },
    challenge6c6Low: { name: 'gridstatus 1 h, 72 h | consumption 95% interval low', unit: 'elo' },
    challenge6c6High: { name: 'gridstatus 1 h, 72 h | consumption 95% interval high', unit: 'elo' },
    challenge6c6Mase: { name: 'gridstatus 1 h, 72 h | consumption MASE', unit: 'score', better: 'lower' },
    challenge6c6MaseStd: { name: 'gridstatus 1 h, 72 h | consumption MASE standard deviation', unit: 'score' },
    rounds7: { name: 'FINGRID rounds', unit: 'count' },
    challenge7c2Low: { name: 'FINGRID | 15 min, 24 h 95% interval low', unit: 'elo' },
    challenge7c2High: { name: 'FINGRID | 15 min, 24 h 95% interval high', unit: 'elo' },
    challenge7c2Mase: { name: 'FINGRID | 15 min, 24 h MASE', unit: 'score', better: 'lower' },
    challenge7c2MaseStd: { name: 'FINGRID | 15 min, 24 h MASE standard deviation', unit: 'score' },
    challenge7c4Low: { name: 'FINGRID | 1 h, 72 h 95% interval low', unit: 'elo' },
    challenge7c4High: { name: 'FINGRID | 1 h, 72 h 95% interval high', unit: 'elo' },
    challenge7c4Mase: { name: 'FINGRID | 1 h, 72 h MASE', unit: 'score', better: 'lower' },
    challenge7c4MaseStd: { name: 'FINGRID | 1 h, 72 h MASE standard deviation', unit: 'score' },
  },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: '529198afc6b0abcb00af',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24],
      model: 0,
      score: 2,
      figureDigest: '27eae609b2607fc34e39',
      setting: '2025 backtest',
      low: [2, 1, 'eloLow'],
      high: [2, 1, 'eloHigh'],
      metrics: {
        challenge2c4: 4,
        challenge2c6: 6,
        mase: 3,
        maseStd: [3, 1, 'std'],
        rounds: 1,
        challenge2c4Low: [4, 1, 'eloLow'],
        challenge2c4High: [4, 1, 'eloHigh'],
        challenge2c4Mase: 5,
        challenge2c4MaseStd: [5, 1, 'std'],
        challenge2c6Low: [6, 1, 'eloLow'],
        challenge2c6High: [6, 1, 'eloHigh'],
        challenge2c6Mase: 7,
        challenge2c6MaseStd: [7, 1, 'std'],
      },
      supplements: [
        {
          anchor: 'A2.T4',
          digest: 'e928b97553ed38799205',
          rows: [4, 2, 10, 6, 3, 5, 9, 11, 13, 8, 7, 18, 19, 12, 16, 15, 14, 20, 17, 21, 23, 22, 24],
          model: 0,
          metrics: {
            challenge3c2: 2,
            challenge3c4: 4,
            challenge3c6: 6,
            rounds3: 1,
            challenge3c2Low: [2, 1, 'eloLow'],
            challenge3c2High: [2, 1, 'eloHigh'],
            challenge3c2Mase: 3,
            challenge3c2MaseStd: [3, 1, 'std'],
            challenge3c4Low: [4, 1, 'eloLow'],
            challenge3c4High: [4, 1, 'eloHigh'],
            challenge3c4Mase: 5,
            challenge3c4MaseStd: [5, 1, 'std'],
            challenge3c6Low: [6, 1, 'eloLow'],
            challenge3c6High: [6, 1, 'eloHigh'],
            challenge3c6Mase: 7,
            challenge3c6MaseStd: [7, 1, 'std'],
          },
          figureDigest: 'dba3a3c539add7b4cb6f',
        },
        {
          anchor: 'A2.T5',
          digest: '5c9c5e56e1c5e9bc525d',
          rows: [3, 2, 5, 16, 6, 7, 10, 11, 12, 4, 9, 17, 13, 15, 18, 8, 14, 19, 20, 21, 24, 22, 23],
          model: 0,
          metrics: {
            challenge4c2: 2,
            challenge4c4: 4,
            challenge4c6: 6,
            rounds4: 1,
            challenge4c2Low: [2, 1, 'eloLow'],
            challenge4c2High: [2, 1, 'eloHigh'],
            challenge4c2Mase: 3,
            challenge4c2MaseStd: [3, 1, 'std'],
            challenge4c4Low: [4, 1, 'eloLow'],
            challenge4c4High: [4, 1, 'eloHigh'],
            challenge4c4Mase: 5,
            challenge4c4MaseStd: [5, 1, 'std'],
            challenge4c6Low: [6, 1, 'eloLow'],
            challenge4c6High: [6, 1, 'eloHigh'],
            challenge4c6Mase: 7,
            challenge4c6MaseStd: [7, 1, 'std'],
          },
          figureDigest: 'e534b79addf7be8ee59a',
        },
        {
          anchor: 'A2.T6',
          digest: 'b99e3b49a6238a49e453',
          rows: [2, 4, 5, 3, 7, 11, 6, 9, 8, 13, 12, 10, 14, 17, 16, 20, 21, 15, 19, 23, 18, 22, 24],
          model: 0,
          metrics: {
            challenge5c2: 2,
            challenge5c4: 4,
            challenge5c6: 6,
            rounds5: 1,
            challenge5c2Low: [2, 1, 'eloLow'],
            challenge5c2High: [2, 1, 'eloHigh'],
            challenge5c2Mase: 3,
            challenge5c2MaseStd: [3, 1, 'std'],
            challenge5c4Low: [4, 1, 'eloLow'],
            challenge5c4High: [4, 1, 'eloHigh'],
            challenge5c4Mase: 5,
            challenge5c4MaseStd: [5, 1, 'std'],
            challenge5c6Low: [6, 1, 'eloLow'],
            challenge5c6High: [6, 1, 'eloHigh'],
            challenge5c6Mase: 7,
            challenge5c6MaseStd: [7, 1, 'std'],
          },
          figureDigest: '45339c81e6643c0b832a',
        },
        {
          anchor: 'A2.T7',
          digest: 'b0ef9253c9d3d2ef3b35',
          rows: [5, 2, 4, 3, 9, 14, 8, 11, 10, 12, 15, 6, 7, 22, 19, 18, 21, 13, 16, 17, 20, 23, 24],
          model: 0,
          metrics: {
            challenge6c2: 2,
            challenge6c4: 4,
            challenge6c6: 6,
            rounds6: 1,
            challenge6c2Low: [2, 1, 'eloLow'],
            challenge6c2High: [2, 1, 'eloHigh'],
            challenge6c2Mase: 3,
            challenge6c2MaseStd: [3, 1, 'std'],
            challenge6c4Low: [4, 1, 'eloLow'],
            challenge6c4High: [4, 1, 'eloHigh'],
            challenge6c4Mase: 5,
            challenge6c4MaseStd: [5, 1, 'std'],
            challenge6c6Low: [6, 1, 'eloLow'],
            challenge6c6High: [6, 1, 'eloHigh'],
            challenge6c6Mase: 7,
            challenge6c6MaseStd: [7, 1, 'std'],
          },
          figureDigest: 'c2d0382b225994df56a5',
        },
        {
          anchor: 'A2.T8',
          digest: 'a2a7197b4cf14c533cd7',
          rows: [2, 5, 3, 4, 6, 7, 8, 9, 11, 13, 12, 10, 14, 17, 16, 19, 20, 15, 22, 23, 18, 21, 24],
          model: 0,
          metrics: {
            challenge7c2: 2,
            challenge7c4: 4,
            rounds7: 1,
            challenge7c2Low: [2, 1, 'eloLow'],
            challenge7c2High: [2, 1, 'eloHigh'],
            challenge7c2Mase: 3,
            challenge7c2MaseStd: [3, 1, 'std'],
            challenge7c4Low: [4, 1, 'eloLow'],
            challenge7c4High: [4, 1, 'eloHigh'],
            challenge7c4Mase: 5,
            challenge7c4MaseStd: [5, 1, 'std'],
          },
          figureDigest: '8f0eb5e6fefcb4f4de99',
        },
      ],
    },
  ],
});
