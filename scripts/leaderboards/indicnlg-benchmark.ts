// IndicNLG Benchmark evaluates five text generation tasks across 11 Indic languages.
// Table 6 on page 8 summarizes 11-language averages (ROUGE-L for BG, HG, SS and QG, and iBLEU for PG) for mT5, SSIB and IB in monolingual and multilingual settings.
// Because PG uses iBLEU while the other four tasks use ROUGE-L, the first task in Table 6 (Biography Generation ROUGE-L) is used as the headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/pdf/2203.05437';

const CONFIGS: { model: string; setting: string; idx: number }[] = [
  { model: 'mT5', setting: 'Monolingual', idx: 0 },
  { model: 'Separate-script IndicBART (SSIB)', setting: 'Monolingual', idx: 1 },
  { model: 'IndicBART (IB)', setting: 'Monolingual', idx: 2 },
  { model: 'mT5', setting: 'Multilingual', idx: 3 },
  { model: 'Separate-script IndicBART (SSIB)', setting: 'Multilingual', idx: 4 },
  { model: 'IndicBART (IB)', setting: 'Multilingual', idx: 5 },
];

const board: Leaderboard = {
  benchmark: 'indicnlg-benchmark',
  static: 'paper',
  url: 'https://arxiv.org/abs/2203.05437',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2203.05437 with robots.txt allowing PDF access.',
  headline: 'The paper reports five tasks using ROUGE-L and iBLEU without a combined overall score, so this is the 11-language Biography Generation ROUGE-L score (first task in Table 6), with the other four tasks in parts.',
  parts: {
    hg: { name: 'Headline Generation (ROUGE-L)', unit: 'score', better: 'higher' },
    ss: { name: 'Sentence Summarization (ROUGE-L)', unit: 'score', better: 'higher' },
    pg: { name: 'Paraphrase Generation (iBLEU)', unit: 'score', better: 'higher' },
    qg: { name: 'Question Generation (ROUGE-L)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pages = (await pdfText(FEED)).split('\f');
    const page = pages.find((p) => p.includes('Table 6: Summary of results on IndicNLG Benchmark'));
    if (!page) throw new Error('IndicNLG Table 6 not found');

    const block = page.slice(page.indexOf('Task'), page.indexOf('Table 6:'));
    const taskVals: Record<string, number[]> = {};
    for (const line of block.split(/\r?\n/)) {
      const m = line.match(/^\s*(BG|HG|SS|PG|QG)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (m) taskVals[m[1]] = m.slice(2).map(Number);
    }
    if (!['BG', 'HG', 'SS', 'PG', 'QG'].every((k) => taskVals[k]?.length === 6)) {
      throw new Error('IndicNLG Table 6 rows incomplete');
    }

    const rows: LeaderboardRow[] = CONFIGS.map(({ model, setting, idx }) => ({
      model,
      setting,
      score: taskVals.BG[idx],
      metrics: {
        hg: taskVals.HG[idx],
        ss: taskVals.SS[idx],
        pg: taskVals.PG[idx],
        qg: taskVals.QG[idx],
      },
    }));
    return checked(rows, 6);
  },
};

export default board;
