import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const URL = 'https://huggingface.co/Qwen/Qwen3-ASR-1.7B';
const FEED = URL + '/raw/main/README.md';
const expected = ['GPT-4o-Transcribe', 'Gemini-2.5-Pro', 'Doubao-ASR-1.0', 'Whisper-large-v3', 'Fun-ASR-MLT-Nano', 'Qwen3-ASR-1.7B'];

export default {
  benchmark: 'opencpop',
  static: 'paper',
  url: URL,
  feed: FEED,
  host: 'Qwen',
  terms: 'Qwen publishes this fixed comparison in the Qwen3-ASR-1.7B model card under Apache 2.0.',
  headline: 'Qwen reports word error rate on the Mandarin singing test recordings in the Opencpop row of its Singing Voice & Song Transcription table. Lower is better.',
  async fetch(): Promise<LeaderboardRow[]> {
    const card = await fetchText(FEED);
    const sections = card.split('<summary>Singing Voice & Song Transcription (WER ↓)</summary>');
    if (sections.length !== 2 || !card.includes('license: apache-2.0')) throw new Error('Review Opencpop protocol or terms');
    const sectionsTables = tables(sections[1].split('</details>')[0]);
    if (sectionsTables.length !== 1) throw new Error('Review Opencpop table');
    const t = sectionsTables[0];
    const models = t[0].slice(1).map(c => c.text.replace(/\s+/g, ''));
    const rows = t.filter(r => r[0]?.text === 'Opencpop');
    if (models.join() !== expected.join() || rows.length !== 1 || rows[0].length !== 7 ||
        t[1][0]?.text !== 'Singing' || t[4] !== rows[0] || t[6][0]?.text !== 'Songs with BGM') {
      throw new Error('Review Opencpop systems or singing category');
    }
    const cells = rows[0].slice(1).map(c => c.text);
    if (cells.join() !== '7.93,6.49,3.80,9.52,2.98,3.08') throw new Error('Review updated Opencpop values');
    return models.map((label, i) => {
      const model = label === 'Gemini-2.5-Pro' ? 'Gemini 2.5 Pro (snapshot unspecified)' : label;
      const r: LeaderboardRow = { model, score: Number(cells[i]) };
      if (label === 'Qwen3-ASR-1.7B') { r.params = 1.7; r.open = true; }
      return r;
    });
  },
} satisfies Leaderboard;
