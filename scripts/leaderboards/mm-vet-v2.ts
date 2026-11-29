// MM-Vet v2 evaluates large multimodal models on interleaved image-text understanding and integrated capabilities.
// Table 2 of arXiv:2408.00765 reports MM-Vet-v2 scores (mean +/- std) and seven core capability splits across 20 VLMs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2408.00765';

const parseMeanStd = (s: string): { mean: number; std: number } => {
  const m = s.match(/(-?\d+(?:\.\d+)?)\s*(?:\\pm|±)\s*(\d+(?:\.\d+)?)/);
  if (m) return { mean: Number(m[1]), std: Number(m[2]) };
  return { mean: numberCell(s), std: Number.NaN };
};

const board: Leaderboard = {
  benchmark: 'mm-vet-v2',
  static: 'paper',
  url: 'https://github.com/yuweihao/MM-Vet',
  feed,
  terms: 'The authors publish Table 2 on arXiv. https://arxiv.org/abs/2408.00765',
  aliases: {
    'LLaVA-v1.5-7B': 'llava-v1-5-7b',
    'LLaVA-v1.5-13B': 'llava-v1-5-13b',
    'InternVL2-40B': 'internvl2-40b',
    'InternVL2-Llama3-76B': 'internvl2-llama3-76b',
    'GPT-4V': 'gpt-4v',
    'Claude 3 Opus': 'claude-3-opus',
  },
  parts: {
    rec: { name: 'Recognition', group: 'Capability' },
    gen: { name: 'Language generation', group: 'Capability' },
    ocr: { name: 'OCR', group: 'Capability' },
    spat: { name: 'Spatial awareness', group: 'Capability' },
    know: { name: 'Knowledge', group: 'Capability' },
    seq: { name: 'Image-text sequence', group: 'Capability' },
    math: { name: 'Math', group: 'Capability' },
  },
  stats: {
    mmVetV1: { name: 'MM-Vet v1', unit: '%', better: 'higher', note: 'Score on the original MM-Vet v1 subset reported alongside v2.' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t2 = tables.find((t) =>
      t[0]?.includes('MM-Vet') &&
      t[0]?.includes('Seq') &&
      t[0]?.includes('MM-Vet-v2'),
    );
    if (!t2) throw new Error('Missing MM-Vet v2 Table 2');

    const rows: LeaderboardRow[] = [];
    for (const cells of t2.slice(1)) {
      const model = (cells[0] ?? '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
      if (!model || cells.length < 10) continue;
      const { mean, std } = parseMeanStd(cells[9] ?? '');
      if (!Number.isFinite(mean)) continue;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['mmVetV1', 1],
        ['rec', 2],
        ['gen', 3],
        ['ocr', 4],
        ['spat', 5],
        ['know', 6],
        ['seq', 7],
        ['math', 8],
      ];
      for (const [k, i] of cols) {
        const v = numberCell(cells[i] ?? '');
        if (Number.isFinite(v)) metrics[k] = v;
      }
      if (Number.isFinite(std)) metrics.std = std;
      rows.push({ model, score: mean, metrics });
    }
    return checked(rows, 20);
  },
};

export default board;
