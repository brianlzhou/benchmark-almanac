import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.emnlp-main.1899/';
const PDF_URL = 'https://aclanthology.org/2026.emnlp-main.1899.pdf';

const board: Leaderboard = {
  benchmark: 'narrator-benchmark',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Table 12 from EMNLP 2026 (ACL Anthology, CC BY 4.0).',
  aliases: {
    'Llama-3.2-1B-Instruct': 'llama-3-2-1b',
  },
  parts: {
    mnd: { name: 'MND', group: 'Dataset', note: 'Zero-shot multiple-choice accuracy (%) on MND (Table 12).' },
    mpst: { name: 'MPST', group: 'Dataset', note: 'Zero-shot multiple-choice accuracy (%) on MPST (Table 12).' },
    narDet: { name: 'NarraDetect', group: 'Dataset', note: 'Zero-shot multiple-choice accuracy (%) on NarraDetect (Table 12).' },
    rocSt: { name: 'ROCStories', group: 'Dataset', note: 'Zero-shot multiple-choice accuracy (%) on ROCStories (Table 12).' },
    sem26: { name: 'SemEval-2026 Task 4', group: 'Dataset', note: 'Zero-shot multiple-choice accuracy (%) on SemEval-2026 Task 4 (Table 12).' },
    storyDb: { name: 'StoryDB', group: 'Dataset', note: 'Zero-shot multiple-choice accuracy (%) on StoryDB (Table 12).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t12Sec = sliceBetween(text, /Model\s+Params\s+MND\s+MPST\s+NarDet\s+ROCSt\s+Sem26\s+StoryDB\s+Overall/i, /Table\s+12:\s+Zero-shot accuracy/i, 12000);

    const rows: LeaderboardRow[] = [];
    for (const line of t12Sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z0-9._-]+)\s+([\d.]+)([BM])\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const model = m[1].trim();
      const params = m[3] === 'M' ? Number(m[2]) / 1000 : Number(m[2]);
      rows.push({
        model,
        params,
        open: true,
        score: Number(m[10]),
        metrics: {
          mnd: Number(m[4]),
          mpst: Number(m[5]),
          narDet: Number(m[6]),
          rocSt: Number(m[7]),
          sem26: Number(m[8]),
          storyDb: Number(m[9]),
        },
      });
    }

    if (rows.length !== 49) {
      throw new Error(`narrator-benchmark: expected 49 models in Table 12, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
