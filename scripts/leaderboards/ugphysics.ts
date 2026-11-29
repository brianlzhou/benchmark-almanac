// UGPhysics evaluates bilingual undergraduate physics reasoning across 5,520 English and Chinese problems.
// Table 4 of arXiv:2502.00334 reports Average accuracy (%) plus English/Chinese overall and three physics domain splits.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2502.00334';

const board: Leaderboard = {
  benchmark: 'ugphysics',
  static: 'paper',
  url: 'https://github.com/YangLabHKUST/UGPhysics',
  feed,
  terms: 'The authors publish Table 4 on arXiv. https://arxiv.org/abs/2502.00334',
  aliases: {
    'OpenAI-o1-mini-2024-09-12': 'o1-mini',
    'GPT-4o-2024-08-06': 'gpt-4o-aug-2024',
    'GPT-4o-mini-2024-07-18': 'gpt-4o-mini',
    'LLaMA3.1-8B-Instruct': 'llama-3-1-8b',
    'LLaMA3.1-70B-Instruct': 'llama-3-1-70b',
    'LLaMA3.3-70B-Instruct': 'llama-3-3-70b-instruct',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Mistral-Nemo-Instruct-2407': 'mistral-nemo',
    'Mistral-Small-Instruct-2409': 'mistral-small-v24-09',
    'Mistral-Large-Instruct-2407': 'mistral-large-2-jul-2024',
    'Yi-1.5-34B-Chat': 'yi-1-5-34b',
  },
  parts: {
    overallEn: { name: 'English Overall', group: 'Language' },
    overallZh: { name: 'Chinese Overall', group: 'Language' },
    mecTherEn: { name: 'Mechanics and Thermodynamics (EN)', group: 'Domain' },
    mecTherZh: { name: 'Mechanics and Thermodynamics (ZH)', group: 'Domain' },
    elecEn: { name: 'Electrodynamics and Optics (EN)', group: 'Domain' },
    elecZh: { name: 'Electrodynamics and Optics (ZH)', group: 'Domain' },
    modernPhysEn: { name: 'Modern Physics (EN)', group: 'Domain' },
    modernPhysZh: { name: 'Modern Physics (ZH)', group: 'Domain' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t4 = tables.find((t) =>
      t[0]?.some((c) => /Modern Physics/i.test(c)) &&
      t[0]?.some((c) => /Average/i.test(c)) &&
      t[1]?.includes('EN') &&
      t[1]?.includes('ZH'),
    );
    if (!t4) throw new Error('Missing UGPhysics Table 4');

    const rows: LeaderboardRow[] = [];
    for (const cells of t4.slice(2)) {
      const model = (cells[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!model || model === (cells[1] ?? '').trim()) continue;
      if (cells.length < 10) continue;
      const avg = numberCell(cells[9] ?? '');
      if (!Number.isFinite(avg)) continue;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['mecTherEn', 1],
        ['mecTherZh', 2],
        ['elecEn', 3],
        ['elecZh', 4],
        ['modernPhysEn', 5],
        ['modernPhysZh', 6],
        ['overallEn', 7],
        ['overallZh', 8],
      ];
      for (const [k, i] of cols) {
        const v = numberCell(cells[i] ?? '');
        if (Number.isFinite(v)) metrics[k] = v;
      }
      rows.push({ model, score: avg, metrics });
    }
    return checked(rows, 25);
  },
};

export default board;
