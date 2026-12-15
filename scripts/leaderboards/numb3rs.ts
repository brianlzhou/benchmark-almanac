// NVIDIA publishes the benchmark-wide neutral transcription WER on the Transcribe model card.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cardNumber, cardTable } from '../lib/boards/hf-card-tables.ts';

const model = 'NVIDIA-Nemotron-3.5-Transcribe-30B-A4B';
const feed = 'https://huggingface.co/nvidia/' + model;
const board: Leaderboard = {
  benchmark: 'numb3rs',
  url: feed + '#english-single-speaker-asr',
  feed,
  terms: 'NVIDIA publishes the Numb3rs transcription result on its public Hugging Face model card.',
  headline: 'Word error rate against spoken-form references with the neutral transcription prompt.',
  async fetch() {
    const html = await fetchText(feed);
    if (!html.includes(model) || !html.includes('Structured-content transcription.') ||
        !html.includes('Numb3rs — neutral prompt') || !html.includes('reasoning disabled and temperature 0')) {
      throw new Error('Numb3rs: check transcription protocol');
    }
    const rows = cardTable(html, ['Benchmark', 'Content', 'WER (%) ↓'])
      .filter(r => r[0] === 'Numb3rs' && r[1] === 'Number transcription');
    if (rows.length !== 1 || rows[0].length !== 3) throw new Error('Numb3rs: missing or ambiguous WER');
    return [{
      model, open: true, setting: 'Neutral prompt, reasoning disabled, temperature 0',
      score: cardNumber(rows[0][2]),
    }];
  },
};
export default board;
