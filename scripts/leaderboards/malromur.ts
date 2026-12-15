// Language and Voice Lab, whisper-large-icelandic-30k-steps-1000h, Evaluation results, WER on Malrómur (Test) and (Dev).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { text } from '../lib/html.ts';

const feed = "https://huggingface.co/language-and-voice-lab/whisper-large-icelandic-30k-steps-1000h";

const board: Leaderboard = {
  benchmark: "malromur",
  url: feed,
  feed,
  host: "Language and Voice Lab",
  static: 'paper',
  terms: "Reykjavík University’s Language and Voice Lab posts the scores publicly on the model card. No audio is retrieved.",
  headline: "Word error rate on the Málrómur test set. The Language and Voice Lab reports development error separately.",
  stats: {
    dev: { name: "Development word error rate", unit: "%", better: "lower" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(feed);
    const model = 'language-and-voice-lab/whisper-large-icelandic-30k-steps-1000h';
    if (!html.includes(model) || !html.includes('language-and-voice-lab/malromur_asr')) throw Error('Missing Icelandic model or dataset');
    const wer = (split: 'Test' | 'Dev') => {
      const label = 'WER on Malrómur (' + split + ')';
      const items = html.split('<li ').map(s => s.split('</li>')[0]).filter(s => s.includes(label + '"'));
      if (items.length !== 1) throw Error('Missing or duplicate ' + label);
      const v = text(items[0]).match(/(\d+\.\d+)\s*$/)?.[1];
      if (!v) throw Error('Missing numeric ' + label);
      return Number(v);
    };
    return checkedRows([{ model, score: wer('Test'), metrics: { dev: wer('Dev') } }], 1, 'Málrómur');
  },
};
export default board;
