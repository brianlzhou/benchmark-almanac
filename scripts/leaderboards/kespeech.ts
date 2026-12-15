// ASR Benchmarks on Public Datasets, Chinese Dialect, KeSpeech row.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { guardFrontierSnapshot, checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://huggingface.co/Qwen/Qwen3-ASR-1.7B";

const board: Leaderboard = {
  benchmark: "kespeech",
  url: feed,
  feed,
  host: "Qwen",
  static: 'paper',
  terms: "The Qwen team publishes the KeSpeech comparison on the public Qwen3-ASR-1.7B model card.",
  headline: "Qwen reports transcription error on KeSpeech under the public ASR table's WER heading. Lower is better.",
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(feed);
    const grids = tables(html).map(t => t.map(r => r.map(c => c.text.replace(/\s+-/g, '-'))));
    function column(label: string, anchor: string) {
      const grid = grids.find(t => t[0]?.[1] === anchor && t.some(r => r[0] === label));
      const row = grid?.find(r => r[0] === label);
      if (!grid || !row || row.length !== grid[0].length || grid[0][0]) throw Error('Missing ' + label + ' table');
      const scores = new Map<string, number>();
      for (let i = 1; i < row.length; i++) {
        const name = grid[0][i];
        if (row[i] === '-') continue;
        if (!name || scores.has(name) || !/^\d+(?:\.\d+)?$/.test(row[i])) throw Error('Invalid ' + label + ' row');
        scores.set(name, Number(row[i]));
      }
      return scores;
    }

    if (!html.includes('Chinese Dialect') || !html.includes('ASR Benchmarks on Public Datasets')) throw Error('ASR heading changed');
    const values = column('KeSpeech', 'GPT-4o-Transcribe');
    return checkedRows(Array.from(values, ([model, score]) => ({
      model: model === 'GPT-4o-Transcribe' ? model + ' (snapshot unspecified)' : guardFrontierSnapshot(model), score,
    })), 6, 'KeSpeech');
  },
};
export default board;
