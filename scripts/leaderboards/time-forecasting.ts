// TIME evaluates probabilistic forecasts. Its Overall Performance table sorts by normalized MASE, lower first.
// The Gradio configuration includes all four overall measures in its leaderboard component.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const FEED = 'https://real-tsf-time-leaderboard.hf.space/config';

type Table = { headers: string[]; data: (string | number)[][] };

const cleanModel = (cell: string) =>
  text(cell.replace(/<span\b[^>]*>[\s\S]*?<\/span>/gi, '')).trim();

const board: Leaderboard = {
  benchmark: 'time-forecasting',
  url: 'https://huggingface.co/spaces/Real-TSF/TIME-leaderboard',
  feed: FEED,
  terms: 'The project lists Apache 2.0 for its code and CC BY-NC 4.0 for the input dataset. https://github.com/zqiao11/TIME',
  stats: {
    crps: { name: 'Continuous ranked probability score', unit: 'score', better: 'lower' },
    crpsRank: { name: 'Continuous ranked probability score rank', unit: 'count', better: 'lower' },
    maseRank: { name: 'Mean absolute scaled error rank', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const config = await fetchJson<{ components: { type: string; props: { value?: Table } }[] }>(FEED);
    const table = config.components.find(
      (c) => (c.type === 'leaderboard' || c.type === 'dataframe') && Array.isArray(c.props?.value?.headers) && c.props.value.headers.includes('MASE (norm.)'),
    )?.props.value;
    if (!table || table.data.length < 48) throw new Error('Unexpected TIME overall table');
    const iModel = table.headers.findIndex((h) => /^model$/i.test(h));
    const iMase = table.headers.indexOf('MASE (norm.)');
    const iCrps = table.headers.indexOf('CRPS (norm.)');
    const iMaseRank = table.headers.indexOf('MASE_rank');
    const iCrpsRank = table.headers.indexOf('CRPS_rank');
    if (iModel < 0 || iMase < 0 || iCrps < 0 || iMaseRank < 0 || iCrpsRank < 0) {
      throw new Error('Unexpected TIME overall table');
    }
    return table.data.map((row): LeaderboardRow => {
      const model = cleanModel(String(row[iModel] ?? ''));
      const score = Number(row[iMase]);
      const crps = Number(row[iCrps]);
      const maseRank = Number(row[iMaseRank]);
      const crpsRank = Number(row[iCrpsRank]);
      if (!model || ![score, crps, maseRank, crpsRank].every(Number.isFinite)) {
        throw new Error('Incomplete TIME row');
      }
      return { model, score, metrics: { crps, maseRank, crpsRank } };
    });
  },
};
export default board;
