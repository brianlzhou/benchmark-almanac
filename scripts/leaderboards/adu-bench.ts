// ADU-Bench evaluates open-ended audio dialogue understanding across general, skill, multilingual, and ambiguity splits.
// Table 1 of arXiv:2412.05167 reports GPT-4 judge Average scores (0 to 10) and four split scores for 16 audio-language models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2412.05167';

const parseParams = (size: string) => {
  const m = size.match(/(\d+(?:\.\d+)?)\s*B/i);
  return m ? Number(m[1]) : undefined;
};

const board: Leaderboard = {
  benchmark: 'adu-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2412.05167',
  feed,
  terms: 'The authors publish Table 1 on arXiv. https://arxiv.org/abs/2412.05167',
  aliases: {
    'Qwen2-Audio': 'qwen2-audio-7b-instruct',
    'GPT-4o': 'gpt-4o-may-2024',
    'Gemini-1.5-Pro': 'gemini-1-5-pro-may-2024',
  },
  parts: {
    general: { name: 'ADU-General', group: 'Split' },
    skill: { name: 'ADU-Skill', group: 'Split' },
    multilingual: { name: 'ADU-Multilingual', group: 'Split' },
    ambiguity: { name: 'ADU-Ambiguity', group: 'Split' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t1 = tables.find((t) =>
      t[0]?.some((c) => /ADU-Bench/i.test(c)) &&
      t[0]?.some((c) => /Human/i.test(c)) &&
      t[1]?.includes('General') &&
      t[1]?.includes('Ambiguity'),
    );
    if (!t1) throw new Error('Missing ADU-Bench Table 1');

    // Count occurrences so models evaluated at two sizes (e.g. SALMONN 7B and 13B) get distinct names.
    const counts = new Map<string, number>();
    for (const cells of t1.slice(2)) {
      const m = (cells[0] ?? '').replace(/\s+/g, ' ').trim();
      if (m) counts.set(m, (counts.get(m) ?? 0) + 1);
    }

    const rows: LeaderboardRow[] = [];
    for (const cells of t1.slice(2)) {
      const base = (cells[0] ?? '').replace(/\s+/g, ' ').trim();
      const size = (cells[1] ?? '').replace(/\s+/g, ' ').trim();
      if (!base || cells.length < 7) continue;
      const avg = numberCell(cells[6] ?? '');
      if (!Number.isFinite(avg)) continue;
      const model = (counts.get(base) ?? 0) > 1 && size && size !== '-' ? `${base}-${size}` : base;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['general', 2],
        ['skill', 3],
        ['multilingual', 4],
        ['ambiguity', 5],
      ];
      for (const [k, i] of cols) {
        const v = numberCell(cells[i] ?? '');
        if (Number.isFinite(v)) metrics[k] = v;
      }
      const row: LeaderboardRow = { model, score: avg, metrics };
      const params = parseParams(size);
      if (params !== undefined) row.params = params;
      rows.push(row);
    }
    return checked(rows, 14);
  },
};

export default board;
