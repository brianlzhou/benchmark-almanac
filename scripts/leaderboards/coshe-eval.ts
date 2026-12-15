// Evaluation, Public benchmarks, full test sets, CoSHE-Eval row, 1,985 clips.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://huggingface.co/abhishekgautamm/whisper-base-hinglish";

const board: Leaderboard = {
  benchmark: "coshe-eval",
  url: feed,
  feed,
  host: "abhishekgautamm",
  static: 'paper',
  terms: "The public Whisper Base Hinglish model card lists the MIT license and reports full-test error rates.",
  headline: "Word error rate over all 1,985 CoSHE-Eval clips after LIPI romanization, with greedy decoding in FP32.",
  stats: {
    clips: { name: "Clips", unit: "count" },
    cer: { name: "Character error rate", unit: "%", better: "lower" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(feed);
    const table = tables(html).find(t => t[0].map(c => c.text).join('|') === 'Dataset|Domain|Clips|WER|CER'
      && t.some(r => r[0]?.text === 'CoSHE-Eval'));
    const row = table?.find(r => r[0]?.text === 'CoSHE-Eval')?.map(c => c.text);
    if (!row || row.length !== 5 || row[2] !== '1,985' || !row.slice(3).every(v => /^\d+\.\d+$/.test(v)) ||
      !/full test sets/i.test(html) || !html.includes('LIPI') || !html.includes('greedy decoding')) {
      throw Error('Expected the complete CoSHE evaluation with romanized references');
    }
    return checkedRows([{ model: 'abhishekgautamm/whisper-base-hinglish', score: Number(row[3]),
      setting: 'Greedy, FP32, LIPI romanized references', params: 0.074, license: 'MIT',
      metrics: { clips: Number(row[2].replace(',', '')), cer: Number(row[4]) } }], 1, 'CoSHE-Eval');
  },
};
export default board;
