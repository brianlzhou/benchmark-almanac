// NVIDIA evaluates the same 160 meetings with two microphone setups. DER (full) is its
// primary diarization metric. Other model-card tables use the same header on different datasets.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { scoredTable, value } from '../lib/boards/extra2-official-tables.ts';

const feed = 'https://huggingface.co/nvidia/Nemotron-3-Diarization';
const header = 'Model|Latency|DER ↓ (3–4 spk)|DER ↓ (5–7 spk)|DER ↓ (full)|SCA ↑ (full)|MAE ↓ (full)';
const board: Leaderboard = {
  benchmark: 'notsofar-1',
  url: feed + '#notsofar1-mhm',
  feed,
  host: 'NVIDIA',
  terms: 'NVIDIA publishes these evaluation results on its public model card and lists OpenMDW 1.1 for the model.',
  headline: 'NVIDIA measures diarization error across 160 meetings with forced-aligned labels, overlapping speech and zero collar tolerance.',
  parts: {
    der34: { name: '3 to 4 speakers', group: 'Speaker count', unit: '%', better: 'lower' },
    der57: { name: '5 to 7 speakers', group: 'Speaker count', unit: '%', better: 'lower' },
  },
  stats: {
    latency: { name: 'Input buffer latency', unit: 'seconds', better: 'lower', note: 'The delay excludes processing time.' },
    sca: { name: 'Speaker counting accuracy', unit: '%', better: 'higher' },
    mae: { name: 'Mean absolute speaker count error', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const source = (await fetchText(feed)).replace(/<!--[\s\S]*?-->/g, '');
    const rows: LeaderboardRow[] = [];
    const size = source.match(/Number of model parameters:<\/strong>\s*([\d.]+)M\b/);
    for (const mode of ['MHM', 'SC']) {
      const section = source.split('id="notsofar1-' + mode.toLowerCase() + '"');
      if (section.length !== 2) throw new Error('Missing or repeated NOTSOFAR1 section');
      const body = section[1].split(/<h[1-6]\b/i, 1)[0];
      if (!text(body.split('<table')[0]).includes('NOTSOFAR1 ' + mode)) throw new Error('Diarization dataset changed');
      const data = scoredTable(tables(body).map(t => t.map(r => r.map(c => c.text))), header);
      for (const [model, latency, der34, der57, full, sca, mae] of data) {
        if (!latency.endsWith(' s')) throw new Error('Latency unit changed');
        rows.push({
          model, setting: mode + ', ' + latency, score: value(full),
          params: model === 'Nemotron-3-Diarization' && size ? value(size[1]) / 1000 : undefined,
          metrics: {
            latency: value(latency.slice(0, -2)), der34: value(der34), der57: value(der57),
            sca: value(sca, 100), mae: value(mae),
          },
        });
      }
    }
    return checkedRows(rows, 14, 'NOTSOFAR-1');
  },
};
export default board;
