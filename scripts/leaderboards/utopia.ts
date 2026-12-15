// UTOPIA evaluates grounded physical reasoning across 39 sub-tasks in 6 textbook physics scenes (3,900 questions).
// Table 3 on page 7 of the PDF reports Zero-shot and Few-shot average accuracy (%) and 6 scene accuracies across vanilla LMs, prompting/decoding baselines, augmented LMs and Mind's Eye (22 rows).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/pdf/2210.05359';

const SCENES = ['motion', 'friction', 'freeFall', 'projection', 'collision', 'incline'] as const;

const board: Leaderboard = {
  benchmark: 'utopia',
  static: 'paper',
  url: 'https://arxiv.org/abs/2210.05359',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2210.05359 with robots.txt allowing PDF access.',
  parts: {
    motion: { name: 'Motion', unit: '%', better: 'higher' },
    friction: { name: 'Friction', unit: '%', better: 'higher' },
    freeFall: { name: 'Free Fall', unit: '%', better: 'higher' },
    projection: { name: 'Projection', unit: '%', better: 'higher' },
    collision: { name: 'Collision', unit: '%', better: 'higher' },
    incline: { name: 'Incline', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pages = (await pdfText(FEED)).split('\f');
    const page = pages.find((p) => p.includes('Table 3:') && /Grounding Gain/.test(p) && /Minerva/.test(p));
    if (!page) throw new Error('UTOPIA Table 3 not found');

    const start = page.indexOf('Existing Methods');
    const end = page.indexOf('Grounding Gain');
    if (start < 0 || end < 0) throw new Error('UTOPIA Table 3 boundaries not found');

    const lines = page.slice(start, end).split('\n').slice(1);
    const rows: LeaderboardRow[] = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || /^(Better Prompting|Optimized Decoding|Augmented LMs|Ours: Mind)/i.test(trimmed)) continue;
      // Match name followed by 14 tokens (number or '-')
      const m = trimmed.match(/^(.+?)\s+((?:(?:\d+(?:\.\d+)?|-)\s+){13}(?:\d+(?:\.\d+)?|-))$/);
      if (!m) continue;
      let model = m[1]
        .replace(/\s*\(ref\.\)\s*$/i, '')
        .replace(/\s*\([⋆*]\)\s*$/i, '')
        .trim();
      if (/^w\/\.\s*/i.test(model)) {
        model = `Mind's Eye + ${model.replace(/^w\/\.\s*/i, '').trim()}`;
      }
      const toks = m[2].trim().split(/\s+/);
      if (toks.length !== 14) continue;

      for (const [offset, setting] of [[0, 'Zero-shot'], [1, 'Few-shot']] as const) {
        const score = num(toks[12 + offset]);
        if (score === undefined) continue;
        const metrics: Record<string, number> = {};
        SCENES.forEach((key, idx) => {
          const v = num(toks[idx * 2 + offset]);
          if (v !== undefined) metrics[key] = v;
        });
        rows.push({ model, setting, score, metrics });
      }
    }
    return checked(rows, 20);
  },
};

export default board;
