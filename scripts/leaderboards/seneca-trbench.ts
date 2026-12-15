import type { Leaderboard } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { guardW4Snapshot, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://huggingface.co/spaces/AlicanKiraz0/seneca-trbench';
const feed = url + '/raw/main/leaderboard_data.csv';
const board: Leaderboard = {
  benchmark: 'seneca-trbench', url, feed,
  terms: 'The SENECA team publishes its leaderboard in a public Hugging Face Space with no crawl restriction on the CSV.',
  headline: 'Combined score with equal weight for the multiple-choice and short-answer tests.',
  parts: { mcq: 'Multiple choice', saq: 'Short answer' },
  async fetch() {
    const rows = parseCsv(await fetchText(feed)).map((r) => {
      const [score, mcq, saq] = ['Combined Score', 'MCQ Score', 'SAQ Score'].map((key) => {
        const raw = r[key]?.trim();
        if (!raw || !(+raw >= 0 && +raw <= 100)) throw new Error('SENECA: invalid ' + key);
        return Number(raw);
      });
      if (Math.abs(score - (mcq + saq) / 2) > 0.011) throw new Error('SENECA: combined score changed');
      return { model: guardW4Snapshot(r.Model), score, metrics: { mcq, saq } };
    });
    return verifyRows(rows, 20, 'SENECA');
  },
};
export default board;
