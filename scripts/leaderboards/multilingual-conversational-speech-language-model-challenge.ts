// Multilingual ASR Benchmarks, MLC-SLM row, 11 languages.
// Language Identification Accuracy, MLC-SLM row, same language coverage.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://huggingface.co/Qwen/Qwen3-ASR-1.7B";

const board: Leaderboard = {
  benchmark: "multilingual-conversational-speech-language-model-challenge",
  url: feed,
  feed,
  host: "Qwen",
  static: 'paper',
  terms: "The Qwen team publishes aggregate ASR and language identification scores on its public Qwen3-ASR-1.7B model card.",
  headline: "Transcription error across all 11 MLC-SLM languages in the Qwen comparison. Language identification accuracy is a separate measure.",
  stats: {
    lid: { name: "Language identification accuracy", unit: "%", better: "higher" },
  },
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

    if (!/MLC-SLM(?:<\/em>)? includes 11 languages/.test(html) || !html.includes('Language Identification Accuracy')) {
      throw Error('MLC-SLM language coverage changed');
    }
    const values = column('MLC-SLM', 'GLM-ASR-Nano-2512');
    const lid = column('MLC-SLM', 'Whisper-large-v3');
    if (lid.size < 3 || [...lid.keys()].some(name => !values.has(name))) throw Error('Unpaired identification scores');
    return checkedRows(Array.from(values, ([model, score]) => ({
      model, score, ...(lid.has(model) ? { metrics: { lid: lid.get(model)! } } : {}),
    })), 5, 'MLC-SLM');
  },
};
export default board;
