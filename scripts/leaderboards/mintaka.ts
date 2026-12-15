// Mintaka tests complex multilingual question answering across nine languages (4,000 test
// questions per language) scored by Hits@1. While Table 5 evaluates English-only models, Table 6
// reports overall multilingual Hits@1 (multi) and per-language Hits@1 across eight non-English
// languages (Arabic, German, Spanish, French, Hindi, Italian, Japanese, Portuguese) for three
// multilingual baselines: mT5-XL, T5-XL for CBQA (with translated inputs), and Rigel (XLM-RoBERTa
// encoder). Scores are reported as 0 to 1 proportions in the paper and scaled to percentages here.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2022.coling-1.138.pdf';

const langs = [
  ['ar', 'Arabic'],
  ['de', 'German'],
  ['es', 'Spanish'],
  ['fr', 'French'],
  ['hi', 'Hindi'],
  ['it', 'Italian'],
  ['ja', 'Japanese'],
  ['pt', 'Portuguese'],
] as const;

const board: Leaderboard = {
  benchmark: 'mintaka',
  static: 'paper',
  url: 'https://aclanthology.org/2022.coling-1.138/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2022.coling-1.138/.',
  parts: Object.fromEntries(langs.map(([k, name]) => [k, { name, group: 'Language', unit: '%' }])),
  async fetch() {
    const pdf = await pdfText(feed);
    const block = pdf.split('Table 6: Results of baselines evaluated multilingually')[0]?.split('\f').at(-1) ?? '';
    if (!block.includes('MT5') || !block.includes('Rigel')) {
      throw new Error('Mintaka Table 6 missing');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const m = line.trim().match(/^(MT5|T5 for CBQA \(translated\)|Rigel)\s+((?:0\.\d{2}\s+){8}0\.\d{2})$/);
      if (!m) continue;
      const raw = m[1];
      const vals = m[2].trim().split(/\s+/).map((v) => Math.round(Number(v) * 100));
      const model = raw === 'MT5' ? 'mT5-XL' : raw === 'T5 for CBQA (translated)' ? 'T5-XL' : 'Rigel (XLM-RoBERTa)';
      const setting = raw === 'T5 for CBQA (translated)' ? 'CBQA with English translation' : 'Multilingual fine-tuned';
      const metrics: Record<string, number> = {};
      langs.forEach(([k], i) => { metrics[k] = vals[i + 1]; });
      rows.push({ model, setting, score: vals[0], metrics });
    }
    return checked(rows, 3);
  },
};

export default board;
