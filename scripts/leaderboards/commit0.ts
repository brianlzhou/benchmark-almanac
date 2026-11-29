// Commit0 evaluates generating entire Python libraries from scratch against unit test suites.
// Table 1 of arXiv:2412.01769 reports pass rates (%) and API costs ($) across three iterative agent stages on Commit0-Lite.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2412.01769';

const parseCell = (raw: string): { pass: number; cost: number } => {
  const s = raw.trim();
  if (!s || s === '-' || s === '–') return { pass: Number.NaN, cost: Number.NaN };
  // Extract optional LaTeX subscript cost like {}_{\phantom{00}1.50} or second numeric token.
  const subMatch = s.match(/_\{\\phantom\{[^}]*\}([\d.]+)\}|_\{([\d.]+)\}/);
  const cleanedMain = s
    .replace(/\{\}_\{[^}]*\}/g, '')
    .replace(/_\{[^}]*\}/g, '')
    .replace(/^0\s+(?=\d)/, '')
    .trim();
  const nums = cleanedMain.match(/\d+(?:\.\d+)?/g) ?? [];
  const pass = nums[0] ? Number(nums[0]) : Number.NaN;
  const costStr = subMatch ? (subMatch[1] ?? subMatch[2]) : nums[1];
  const cost = costStr ? Number(costStr) : Number.NaN;
  return { pass, cost };
};

const board: Leaderboard = {
  benchmark: 'commit0',
  static: 'paper',
  url: 'https://commit-0.github.io/',
  feed,
  terms: 'The authors publish Table 1 on arXiv. https://arxiv.org/abs/2412.01769',
  aliases: {
    'OpenAI o1-preview': 'o1-preview',
    'Claude 3.5 Sonnet': 'claude-3-5-sonnet',
    'DeepSeek-V2.5': 'deepseek-v2-5-sep-2024',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b',
    'Llama-3.1-405B-Instruct': 'llama-3-1-405b',
    Codestral: 'codestral',
  },
  parts: {
    stage1: { name: 'Stage 1', group: 'Agent stage' },
    stage2: { name: 'Stage 2', group: 'Agent stage' },
  },
  stats: {
    stage3Cost: { name: 'Stage 3 cost', unit: 'usd', better: 'lower', note: 'Total API inference cost in USD to run Stage 3 on Commit0-Lite.' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t1 = tables.find((t) =>
      t[0]?.some((c) => /Stage 1/i.test(c)) &&
      t[0]?.some((c) => /Stage 3/i.test(c)) &&
      t.some((r) => /Claude 3\.5 Sonnet/i.test(r[0] ?? '')) &&
      t.some((r) => /Codestral/i.test(r[0] ?? '')),
    );
    if (!t1) throw new Error('Missing Commit0 Table 1');

    const rows: LeaderboardRow[] = [];
    for (const cells of t1.slice(1)) {
      const model = (cells[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!model) continue;
      const s1 = parseCell(cells[1] ?? '');
      const s2 = parseCell(cells[2] ?? '');
      const s3 = parseCell(cells[3] ?? '');
      if (!Number.isFinite(s3.pass)) continue;
      const metrics: Record<string, number> = {};
      if (Number.isFinite(s1.pass)) metrics.stage1 = s1.pass;
      if (Number.isFinite(s2.pass)) metrics.stage2 = s2.pass;
      if (Number.isFinite(s3.cost)) metrics.stage3Cost = s3.cost;
      rows.push({ model, score: s3.pass, metrics });
    }
    return checked(rows, 7);
  },
};

export default board;
