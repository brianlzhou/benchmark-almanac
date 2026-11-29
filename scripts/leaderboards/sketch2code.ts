// Sketch2Code evaluates vision-language models on converting hand-drawn UI sketches into functional HTML/CSS code.
// Table 1 (index 0) of arXiv:2410.16232 reports Layout Similarity (%), Text/Image/Other IoU, and Human Satisfaction across 10 VLMs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2410.16232';

const optNum = (s: string) => {
  const cleaned = s.replace(/[%*,\s]/g, '').trim();
  if (!cleaned || cleaned === '-' || cleaned === '–' || cleaned === '—') return Number.NaN;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : Number.NaN;
};

const board: Leaderboard = {
  benchmark: 'sketch2code',
  static: 'paper',
  url: 'https://salt-nlp.github.io/Sketch2Code-Project-Page/',
  feed,
  terms: 'The authors publish Table 1 on arXiv. https://arxiv.org/abs/2410.16232',
  aliases: {
    'GPT-4o': 'gpt-4o-may-2024',
    'GPT-4o-Mini': 'gpt-4o-mini',
    'Claude-3-Opus': 'claude-3-opus',
    'Claude-3.5-Sonnet': 'claude-3-5-sonnet',
    'Claude-3-Sonnet': 'claude-3-sonnet',
    'Claude-3-Haiku': 'claude-3-haiku',
    'Gemini-1.5-Pro': 'gemini-1-5-pro-may-2024',
    'Gemini-1.5-Flash': 'gemini-1-5-flash-may-2024',
    'InternVL2-8B': 'internvl2-8b',
    'InternVL2-8b': 'internvl2-8b',
  },
  stats: {
    textIou: { name: 'Text IoU', unit: '%', better: 'higher', note: 'Intersection-over-union of rendered text bounding boxes.' },
    imageIou: { name: 'Image IoU', unit: '%', better: 'higher', note: 'Intersection-over-union of rendered image elements.' },
    otherIou: { name: 'Other IoU', unit: '%', better: 'higher', note: 'Intersection-over-union of non-text, non-image layout elements.' },
    humanSat: { name: 'Human satisfaction', unit: '%', better: 'higher', note: 'Close-match human evaluation rate reported for Direct prompting.' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t0 = tables.find((t) =>
      t[0]?.some((c) => /Layout Sim/i.test(c)) &&
      t[0]?.some((c) => /Text IoU/i.test(c)) &&
      t[0]?.some((c) => /Human Sat/i.test(c)),
    );
    if (!t0) throw new Error('Missing Sketch2Code Table 1');

    const rows: LeaderboardRow[] = [];
    let currentModel = '';
    for (const cells of t0.slice(1)) {
      const mCell = (cells[0] ?? '').replace(/\s+/g, ' ').trim();
      if (mCell) currentModel = mCell;
      const setting = (cells[1] ?? '').replace(/\s+/g, ' ').trim();
      if (!currentModel || !setting) continue;
      const layoutSim = optNum(cells[2] ?? '');
      if (!Number.isFinite(layoutSim)) continue;
      const metrics: Record<string, number> = {};
      const textIou = optNum(cells[3] ?? '');
      const imageIou = optNum(cells[4] ?? '');
      const otherIou = optNum(cells[5] ?? '');
      const humanSat = optNum(cells[6] ?? '');
      if (Number.isFinite(textIou)) metrics.textIou = textIou;
      if (Number.isFinite(imageIou)) metrics.imageIou = imageIou;
      if (Number.isFinite(otherIou)) metrics.otherIou = otherIou;
      if (Number.isFinite(humanSat)) metrics.humanSat = humanSat;
      rows.push({ model: currentModel, setting, score: layoutSim, metrics });
    }
    return checked(rows, 18);
  },
};

export default board;
