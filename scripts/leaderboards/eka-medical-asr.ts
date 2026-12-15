// Eka Medical ASR Evaluation Dataset (Eka Care): 3,900+ Indian-context medical speech recordings.
// Converts published 0-to-1 WER, CER, semWER, and kwWER fractions to percentages (lower is better).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const URL = 'https://huggingface.co/datasets/ekacare/eka-medical-asr-evaluation-dataset';
const FEED = 'https://huggingface.co/datasets/ekacare/eka-medical-asr-evaluation-dataset/raw/main/README.md';

const toPct = (v: number) => Number((v <= 1 ? v * 100 : v).toFixed(2));

const board: Leaderboard = {
  benchmark: 'eka-medical-asr',
  url: URL,
  feed: FEED,
  terms: 'Eka Care publishes the Eka Medical ASR Evaluation Dataset and baseline table on Hugging Face under the MIT license.',
  static: 'paper',
  stats: {
    cer: { name: 'CER', unit: '%', better: 'lower', note: 'Character error rate.' },
    semWer: { name: 'semWER', unit: '%', better: 'lower', note: 'Semantic word error rate.' },
    kwWer: { name: 'kwWER', unit: '%', better: 'lower', note: 'Keyword word error rate on medical terms.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = markdownTables(md).find(
      (t) => t[0]?.some((c) => /^WER$/i.test(c)) && t[0]?.some((c) => /^CER$/i.test(c)),
    );
    if (!tbl) throw new Error('Eka Medical ASR table not found in README.md');
    const head = tbl[0];
    const iModel = 0;
    const iWer = head.findIndex((c) => /^WER$/i.test(c));
    const iCer = head.findIndex((c) => /^CER$/i.test(c));
    const iSem = head.findIndex((c) => /^semWER$/i.test(c));
    const iKw = head.findIndex((c) => /^kwWER$/i.test(c));
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = r[iModel]?.trim();
      const wer = num(r[iWer]);
      if (!model || wer === undefined) continue;
      const metrics: Record<string, number> = {};
      const cer = iCer >= 0 ? num(r[iCer]) : undefined;
      const sem = iSem >= 0 ? num(r[iSem]) : undefined;
      const kw = iKw >= 0 ? num(r[iKw]) : undefined;
      if (cer !== undefined) metrics.cer = toPct(cer);
      if (sem !== undefined) metrics.semWer = toPct(sem);
      if (kw !== undefined) metrics.kwWer = toPct(kw);
      rows.push({
        model,
        score: toPct(wer),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`Eka Medical ASR returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
