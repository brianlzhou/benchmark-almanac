import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://raw.githubusercontent.com/mlresearch/v267/main/assets/guo25o/guo25o.pdf';

const board: Leaderboard = {
  benchmark: 'sns-bench',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v267/guo25o.html',
  feed: FEED,
  terms: 'Table 2 from the SNS-Bench ICML 2025 paper (PMLR v267, CC BY 4.0).',
  headline: 'Overall average score (%) across all eight social networking service tasks from Table 2, with per-task averages in parts.',
  parts: {
    noteTaxonomy: { name: 'Note-Taxonomy Avg.', unit: '%' },
    noteHashtag: { name: 'Note-Hashtag Avg.', unit: '%' },
    noteQueryCorr: { name: 'Note-QueryCorr Avg.', unit: '%' },
    noteMrc: { name: 'Note-MRC Avg.', unit: '%' },
    noteNer: { name: 'Note-NER', unit: '%' },
    noteGender: { name: 'Note-Gender', unit: '%' },
    noteChlw: { name: 'Note-CHLW', unit: '%' },
    noteQueryGen: { name: 'Note-QueryGen', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 2:\s*Results of different models on the SNS-B\s*ENCH/, /Note-MRC \[Complex\]\s+Note-MRC \[Simple\]/, 12000);
    const parsed = parsePdfRows(sec, { minNums: 17, maxNums: 17 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const cleanName = r.label.replace(/\s*\(\d+(?:\.\d+)?B\)\s*$/i, '').trim();
      if (isRefRow(cleanName)) continue;
      const n = r.nums;
      const avg = n[16];
      if (!Number.isFinite(avg)) continue;
      rows.push({
        model: /^gemini-2\.0-flash-exp$/i.test(cleanName) ? 'Gemini 2.0 Flash Experimental' : guardSnapshot(/^(?:Llama-3\.[12]-(?:3B|8B)|Qwen-?2\.5-(?:1\.5B|7B|32B|72B))$/i.test(cleanName) ? cleanName + '-Base' : cleanName),
        score: avg,
        metrics: {
          noteTaxonomy: n[2],
          noteHashtag: n[5],
          noteQueryCorr: n[8],
          noteMrc: n[11],
          noteNer: n[12],
          noteGender: n[13],
          noteChlw: n[14],
          noteQueryGen: n[15],
        },
      });
    }
    if (rows.length < 24) throw new Error('SNS-Bench Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
