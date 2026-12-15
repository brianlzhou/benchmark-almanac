// HUB5 2000 English Switchboard evaluates spontaneous conversational telephone speech recognition by Word Error Rate (WER %).
// Reads Table 8 from the Microsoft 2016 human-parity arXiv HTML paper, using Switchboard (SWB) LSTM-LM WER (%) as headline and CallHome plus N-gram/RNN-LM WER in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1610.05256';

const board: Leaderboard = {
  benchmark: 'hub5-2000-english-switchboard-evaluation',
  url: 'https://arxiv.org/abs/1610.05256',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Word Error Rate (WER %, lower is better) on the NIST 2000 Switchboard (SWB) subset with LSTM-LM rescoring from Table 8, with CallHome (CH) and N-gram/RNN-LM results in stats.',
  stats: {
    amTrainGpuFactor: { name: 'GPU acoustic training time factor', unit: 'score', note: 'Table 7 architecture time divided by speech duration.' },
    amEvalGpuFactor: { name: 'GPU acoustic evaluation time factor', unit: 'score', note: 'Table 7 architecture time divided by speech duration.' },
    amEvalCpuFactor: { name: 'CPU acoustic evaluation time factor', unit: 'score', note: 'Table 7 architecture time divided by speech duration.' },
    decodingGpuFactor: { name: 'GPU decoding time factor', unit: 'score', note: 'Table 7 decoding time divided by speech duration, including acoustic evaluation.' },
    chLstm: { name: 'CallHome LSTM-LM WER', unit: '%', better: 'lower' },
    swbRnn: { name: 'Switchboard RNN-LM WER', unit: '%', better: 'lower' },
    swbNgram: { name: 'Switchboard N-gram LM WER', unit: '%', better: 'lower' },
    chNgram: { name: 'CallHome N-gram LM WER', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = paperTables(html).map(grid);
    const timings = tables.find(t => t[0]?.[0] === 'Processing step' && t[0]?.[1] === 'Hardware');
    if (!timings) throw new Error('HUB5 2000 Table 7 missing');
    const table = tables.find(
      (t) => t[0]?.[0] === 'Model' && t[0]?.includes('LSTM-LM') && t[1]?.includes('SWB'),
    );
    if (!table) throw new Error('HUB5 2000 Table 8 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const model = (r[0] ?? '').replace(/\s+/g, ' ').trim();
      const swbLstm = num(r[6]);
      if (!model || swbLstm === undefined) continue;
      const metrics: Record<string, number> = {};
      // Only the unqualified architectures from Table 8. No propagation to variants or ensembles.
      const col = timings[0].indexOf(model === 'ResNet' ? 'ResNet-CNN' : model);
      if (col >= 2 && ['ResNet', 'LACE', 'BLSTM'].includes(model)) {
        for (const [label, hardware, key] of [
          ['AM training', 'GPU', 'amTrainGpuFactor'], ['AM evaluation', 'GPU', 'amEvalGpuFactor'],
          ['AM evaluation', 'CPU', 'amEvalCpuFactor'], ['Decoding', 'GPU', 'decodingGpuFactor'],
        ]) {
          const value = timings.find(row => row[0] === label && row[1] === hardware)?.[col];
          if (value && /^\d+(\.\d+)?$/.test(value)) metrics[key] = Number(value);
        }
      }
      const chNg = num(r[1]); if (chNg !== undefined) metrics.chNgram = chNg;
      const swbNg = num(r[2]); if (swbNg !== undefined) metrics.swbNgram = swbNg;
      const swbRnn = num(r[4]); if (swbRnn !== undefined) metrics.swbRnn = swbRnn;
      const chLstm = num(r[5]); if (chLstm !== undefined) metrics.chLstm = chLstm;
      rows.push({ model, score: swbLstm, metrics });
    }
    return checked(rows, 10);
  },
};

export default board;
