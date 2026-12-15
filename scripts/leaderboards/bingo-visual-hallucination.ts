// The source reports no overall score. The headline is the plain mean of the 10 parts, computed by this importer.
// Bingo evaluates visual hallucination in multimodal LLMs across Region, OCR and Factual bias plus Image-to-Image and Text-to-Image interference.
// Table 4 reports exact accuracy (%) across all 10 bias and interference columns for 3 multimodal models (LLaVA-v1.5, Bard and GPT-4V).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2311.03287';
const r2 = (v: number) => Math.round(v * 100) / 100;

const COLS: [string, string][] = [
  ['regionWest', 'Region Bias, The West'],
  ['regionOthers', 'Region Bias, Others'],
  ['ocrEnglish', 'OCR Bias, English'],
  ['ocrOthers', 'OCR Bias, Others'],
  ['factual', 'Factual Bias, Factual'],
  ['counterfactual', 'Factual Bias, Counterfactual'],
  ['imgInterfOff', 'Image-to-Image Interference Off'],
  ['imgInterfOn', 'Image-to-Image Interference On'],
  ['txtInterfOff', 'Text-to-Image Interference Off'],
  ['txtInterfOn', 'Text-to-Image Interference On'],
];

const board: Leaderboard = {
  benchmark: 'bingo-visual-hallucination',
  static: 'paper',
  url: 'https://arxiv.org/abs/2311.03287',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2311.03287 with robots.txt allowing HTML access.',
  aliases: {
    'GPT-4V(ision)': 'gpt-4v',
    'LLaVA-v1.5': 'llava-v1-5-13b',
  },
  headline: 'Table 4 reports accuracy (%) separately across 10 bias and interference columns without an overall average, so this is the plain mean across all 10 columns.',
  parts: Object.fromEntries(COLS.map(([k, name]) => [k, { name, unit: '%', better: 'higher' as const }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[1] === 'Bias' && g[0]?.[7] === 'Interference' && g[2]?.[1] === 'The West');
    if (!t) throw new Error('Bingo Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(3)) {
      const model = (r[0] ?? '').trim();
      if (!model) continue;
      const vals = r.slice(1, 11).map((c) => num(c));
      if (!vals.every((v): v is number => v !== undefined)) continue;
      const metrics: Record<string, number> = {};
      COLS.forEach(([k], i) => { metrics[k] = vals[i]; });
      rows.push({
        model,
        score: r2(vals.reduce((a, b) => a + b, 0) / vals.length),
        metrics,
      });
    }
    return checked(rows, 3);
  },
};

export default board;
