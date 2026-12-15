import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://ojs.aaai.org/index.php/AAAI/article/download/29914/31598';

const MODELS = [
  'GPT-4 (snapshot unspecified)',
  'GPT-3.5-Turbo (snapshot unspecified)',
  'InternLM-7B',
  'ChatGLM2-6B',
  'Chinese-Alpaca-Plus-13B',
  'Baichuan-13B',
  'MOSS-16B',
  'LLaMA-65B',
];

function parseSlashRow(line: string): number[] {
  const out: number[] = [];
  for (const m of line.matchAll(/(\d+\.\d+)\s*\/\s*(\d+\.\d+)/g)) {
    out.push(round((Number(m[1]) + Number(m[2])) / 2, 2));
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'ck12-chinese',
  static: 'paper',
  url: 'https://ojs.aaai.org/index.php/AAAI/article/view/29914',
  feed: FEED,
  terms: 'Table 1 from the CK12 AAAI 2024 paper (AAAI Press, open access).',
  headline: 'Mean zero-shot accuracy (%) averaged across Arts and Science on Single-Choice, Multi-Choice, Filling, and Judging K-12 question types from Table 1.',
  parts: {
    singleChoice: { name: 'Single-Choice (ZS)', unit: '%' },
    multiChoice: { name: 'Multi-Choice (ZS)', unit: '%' },
    filling: { name: 'Fill-in-the-Blank (ZS)', unit: '%' },
    judging: { name: 'True/False Judging (ZS)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+GPT-4\s+ChatGPT\s+InternLM/, /Table 1:\s*Models tested in four modes/, 9000);
    const zsRows: number[][] = [];
    for (const line of sec.split(/\r?\n/)) {
      if (!/\bZS\b/.test(line) || /ZS-CoT/.test(line)) continue;
      const vals = parseSlashRow(line);
      if (vals.length === 8) zsRows.push(vals);
    }
    // Order in Table 1: 0=Single, 1=Single*, 2=Single**, 3=Multi, 4=Multi*, 5=Multi**, 6=Filling, 7=Judging
    if (zsRows.length < 8) throw new Error('CK12 Table 1 ZS parse incomplete: ' + zsRows.length);
    const single = zsRows[0];
    const multi = zsRows[3];
    const filling = zsRows[6];
    const judging = zsRows[7];
    return MODELS.map((m, i) => ({
      model: guardSnapshot(m),
      score: round((single[i] + multi[i] + filling[i] + judging[i]) / 4, 2),
      metrics: {
        singleChoice: single[i],
        multiChoice: multi[i],
        filling: filling[i],
        judging: judging[i],
      },
    }));
  },
};

export default board;
