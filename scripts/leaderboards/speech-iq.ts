import type { Leaderboard } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
const feed = 'https://huggingface.co/spaces/nvidia/Speech-IQ-leaderboard/raw/main/SpeechIQ_table.csv';
export default {
  benchmark: 'speech-iq', url: 'https://huggingface.co/spaces/nvidia/Speech-IQ-leaderboard', feed,
  terms: 'The public Space declares Apache 2.0 and publishes its leaderboard CSV.',
  parts: { remember: { name: 'Remember', unit: 'score' }, understand: { name: 'Understand', unit: 'score' }, apply: { name: 'Apply', unit: 'score' } },
  async fetch() {
    const rows = parseCsv(await fetchText(feed));
    if (!rows.length) throw new Error('SpeechIQ CSV empty');
    return rows.map(r => {
      const number = (key: string) => {
        if (!r[key]?.trim() || !Number.isFinite(Number(r[key]))) throw new Error(`Invalid SpeechIQ ${key}`);
        return Number(r[key]);
      };
      const names = r.Setup.trim().split(/\s*\+\s*/);
      return { model: r.Setup.trim(), ...(names.length > 1 ? { models: names } : {}),
        setting: r['Model Type'], score: number('Speech IQ'),
        metrics: { remember: number('Remember'), understand: number('Understand'), apply: number('Apply') } };
    });
  },
} satisfies Leaderboard;
