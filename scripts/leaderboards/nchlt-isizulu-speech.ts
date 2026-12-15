// Fort and Tyers, Interspeech 2025, Table 2. All three fine-tunes use the
// same clean NCHLT isiZulu evaluation. The other tables evaluate learner speech.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://www.isca-archive.org/interspeech_2025/fort25_interspeech.pdf';
const settings: Record<string,string> = {
  L2: 'L2 teacher recordings (2,493)', NCHLT: 'NCHLT training recordings (41,871)',
  'L2+NCHLT': 'L2 teachers and NCHLT training recordings',
};
const board: Leaderboard = {
  benchmark: 'nchlt-isizulu-speech', feed, url: feed, static: 'paper',
  terms: 'ISCA hosts the paper and the authors’ native-speaker test comparison in Table 2.',
  headline: 'Word error rate on the clean NCHLT isiZulu test split. The settings identify the training data for each Wav2Vec2-BERT model.',
  stats: { cer: {name: 'Character error rate', unit: '%', better: 'lower'} },
  async fetch() {
    const report = await pdfText(feed);
    const page = report.split('\f').find(p => p.includes('Table 2: Model results on NCHLT test data'));
    if (!page || !report.includes('nchlt-clean') || !report.includes('Wav2Vec2-BERT') || !report.includes('2,493') ||
        !report.includes('41871') || !/^\s*Model\s+WER\s+CER\b/m.test(page)) throw new Error('Review NCHLT Table 2');
    const rows: LeaderboardRow[] = [];
    for (const line of page.split('Table 2:')[1].split('\n')) {
      const match = line.match(/^\s*(L2|NCHLT|L2\+NCHLT)\s+(0\.\d+)\s+(0\.\d+)\b/);
      if (!match) continue;
      const [, name, wer, cer] = match;
      rows.push({model:'Wav2Vec2-BERT', setting: settings[name],
        score: Number(wer + 'e2'), metrics:{cer: Number(cer + 'e2')}});
    }
    if (rows.length !== 3 || new Set(rows.map(r => r.setting)).size !== 3) throw new Error('Incomplete NCHLT comparison');
    return rows;
  },
};
export default board;
