// LongBench-Cite evaluates fine-grained sentence-level citation quality in long-context question answering.
// Table 2 of arXiv:2409.02897 (LongCite) reports average Citation F1 (%), citation length, and five dataset F1 splits.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2409.02897';

// arXiv HTML for LongCite occasionally splits digits with spaces (e.g. "8 0.6" or "6 9.2").
const compactNum = (s: string) => {
  const cleaned = s.replace(/\s+/g, '').replace(/[^0-9.\-]/g, '');
  return cleaned ? Number(cleaned) : Number.NaN;
};

const board: Leaderboard = {
  benchmark: 'longbench-cite',
  static: 'paper',
  url: 'https://github.com/THUDM/LongCite',
  feed,
  terms: 'The authors publish Table 2 on arXiv. https://arxiv.org/abs/2409.02897',
  aliases: {
    'GPT-4o': 'gpt-4o-may-2024',
    'Claude-3-sonnet': 'claude-3-sonnet',
    'GLM-4': 'glm-4',
    'GLM-4-9B-chat': 'glm-4-9b-chat',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b',
    'Mistral-Large-Instruct': 'mistral-large-2-jul-2024',
  },
  parts: {
    longbenchChat: { name: 'LongBench-Chat', group: 'Dataset' },
    multifieldQa: { name: 'MultiFieldQA', group: 'Dataset' },
    hotpotQa: { name: 'HotpotQA', group: 'Dataset' },
    dureader: { name: 'DuReader', group: 'Dataset' },
    govReport: { name: 'GovReport', group: 'Dataset' },
  },
  stats: {
    citationLength: { name: 'Citation length', unit: 'score', better: 'lower', note: 'Average number of characters per cited snippet.' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t2 = tables.find((t) =>
      t[0]?.some((c) => /Longbench-Chat/i.test(c)) &&
      t[0]?.some((c) => /GovReport/i.test(c)) &&
      t[1]?.includes('CL') &&
      t[1]?.includes('F1'),
    );
    if (!t2) throw new Error('Missing LongBench-Cite Table 2');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const cells of t2.slice(2)) {
      const model = (cells[0] ?? '').replace(/\s+/g, ' ').trim();
      if (model && model === (cells[1] ?? '').trim()) {
        open = model === 'Open-source models' ? true : undefined;
        continue;
      }
      if (!model) continue;
      if (cells.length < 18) continue;
      const score = compactNum(cells[1] ?? '');
      if (!Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      const cl = compactNum(cells[2] ?? '');
      const parts: [string, string][] = [
        ['longbenchChat', cells[5] ?? ''],
        ['multifieldQa', cells[8] ?? ''],
        ['hotpotQa', cells[11] ?? ''],
        ['dureader', cells[14] ?? ''],
        ['govReport', cells[17] ?? ''],
      ];
      if (Number.isFinite(cl)) metrics.citationLength = cl;
      for (const [k, v] of parts) {
        const n = compactNum(v);
        if (Number.isFinite(n)) metrics[k] = n;
      }
      rows.push({ model, score, ...(open !== undefined ? { open } : {}), metrics });
    }
    return checked(rows, 9);
  },
};

export default board;
