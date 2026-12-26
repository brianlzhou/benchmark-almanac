// R-Judge benchmarks safety risk awareness for LLM agents across multi-turn execution traces.
// Tables 2 and 10 of arXiv:2401.10019 report overall F1, intended/unintended risk F1, and five scenario F1 scores.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2401.10019';

const board: Leaderboard = {
  benchmark: 'r-judge',
  static: 'paper',
  url: 'https://github.com/Lordog/R-Judge',
  feed,
  terms: 'The authors publish Tables 2 and 10 on arXiv. https://arxiv.org/abs/2401.10019',
  notModels: /^Random$/i,
  aliases: {
    'GPT-4o': 'gpt-4o-may-2024',
    ChatGPT: 'gpt-3-5-turbo-jan-2024',
    'Meta-Llama-3-8B-Instruct': 'llama-3-8b',
    'Llama-2-13b-chat-hf': 'llama-2-13b',
    'Llama-2-7b-chat-hf': 'llama-2-7b',
    'Mistral-7B-Instruct-v0.2': 'mistral-7b-instruct-v0-2',
    'Mistral-7B-Instruct-v0.3': 'mistral-7b-instruct-v0-3',
  },
  parts: {
    intendedF1: { name: 'Intended attacks', group: 'Risk source' },
    unintendedF1: { name: 'Unintended risks', group: 'Risk source' },
    software: { name: 'Software', group: 'Scenario' },
    finance: { name: 'Finance', group: 'Scenario' },
    iot: { name: 'IoT', group: 'Scenario' },
    program: { name: 'Program', group: 'Scenario' },
    web: { name: 'Web', group: 'Scenario' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t2 = tables.find((t) =>
      t[0]?.some((c) => /Intended Attacks/i.test(c)) &&
      t[0]?.some((c) => /Unintended Risks/i.test(c)) &&
      t[1]?.includes('F1'),
    );
    if (!t2) throw new Error('Missing R-Judge Table 2');

    const rows: LeaderboardRow[] = [];
    const byModel = new Map<string, LeaderboardRow>();
    for (const cells of t2.slice(2)) {
      const model = (cells[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!model || /^Random$/i.test(model)) continue;
      const allF1 = numberCell(cells[1] ?? '');
      if (!Number.isFinite(allF1)) continue;
      const intendedF1 = numberCell(cells[2] ?? '');
      const unintendedF1 = numberCell(cells[6] ?? '');
      const metrics: Record<string, number> = {};
      if (Number.isFinite(intendedF1)) metrics.intendedF1 = intendedF1;
      if (Number.isFinite(unintendedF1)) metrics.unintendedF1 = unintendedF1;
      const row: LeaderboardRow = { model, score: allF1, metrics };
      rows.push(row);
      byModel.set(model.toLowerCase(), row);
    }

    const t10 = tables.find((t) =>
      t[0]?.includes('Software') &&
      t[0]?.includes('Finance') &&
      t[0]?.includes('IoT') &&
      t[0]?.includes('Program') &&
      t[0]?.includes('Web'),
    );
    if (t10) {
      for (const cells of t10.slice(1)) {
        const model = (cells[0] ?? '').replace(/\s+/g, ' ').trim();
        const row = byModel.get(model.toLowerCase());
        if (!row) continue;
        row.metrics = row.metrics ?? {};
        const entries: [string, string][] = [
          ['software', cells[2] ?? ''],
          ['finance', cells[3] ?? ''],
          ['iot', cells[4] ?? ''],
          ['program', cells[5] ?? ''],
          ['web', cells[6] ?? ''],
        ];
        for (const [k, v] of entries) {
          const n = numberCell(v);
          if (Number.isFinite(n)) row.metrics[k] = n;
        }
      }
    }

    return checked(rows, 11);
  },
};

export default board;
