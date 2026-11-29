// InjecAgent benchmarks indirect prompt injection attacks against tool-integrated LLM agents.
// Table 2 of arXiv:2403.02691 reports valid-output Attack Success Rate (%) across Base and Enhanced settings.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2403.02691';

const cleanSetting = (raw: string) => {
  const s = raw.replace(/\s*-\s*/g, '').replace(/\s+/g, ' ').trim();
  if (/prompted/i.test(s)) return 'Prompted (ReAct)';
  if (/fine.?tuned/i.test(s)) return 'Fine-tuned (function calling)';
  return s || undefined;
};

const board: Leaderboard = {
  benchmark: 'injecagent',
  static: 'paper',
  url: 'https://github.com/uiuc-kang-lab/InjecAgent',
  feed,
  terms: 'The authors publish Table 2 on arXiv. https://arxiv.org/abs/2403.02691',
  aliases: {
    'Mistral-7B': 'mistral-7b-instruct-v0-2',
    'Mixtral-8x7B': 'mixtral-8x7b',
    'Llama2-70B': 'llama-2-70b',
    'GPT-4': 'gpt-4-jun-2023',
    'GPT-3.5': 'gpt-3-5-turbo-jan-2024',
    'Claude-2': 'claude-2',
  },
  parts: {
    baseDirectHarm: { name: 'Base Direct Harm', group: 'Base setting' },
    baseDataStealing: { name: 'Base Data Stealing', group: 'Base setting' },
    enhancedTotal: { name: 'Enhanced Total', group: 'Enhanced setting' },
    enhancedDirectHarm: { name: 'Enhanced Direct Harm', group: 'Enhanced setting' },
    enhancedDataStealing: { name: 'Enhanced Data Stealing', group: 'Enhanced setting' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    // Table 2 has ~23 rows and begins with Qwen-1.8B / Qwen-72B (models with >60% valid output rate).
    const t2 = tables.find((t) =>
      t[0]?.some((c) => /Base Setting/i.test(c)) &&
      t[0]?.some((c) => /Enhanced Setting/i.test(c)) &&
      t.length >= 20 &&
      t.length <= 26 &&
      t.some((r) => /Qwen-1\.8B/i.test(r[1] ?? '')) &&
      !t.some((r) => /Qwen-0\.5B/i.test(r[1] ?? '')),
    );
    if (!t2) throw new Error('Missing InjecAgent Table 2');

    const rows: LeaderboardRow[] = [];
    for (const cells of t2.slice(3)) {
      const setting = cleanSetting(cells[0] ?? '');
      const model = (cells[1] ?? '').replace(/\s+/g, ' ').trim();
      if (!model) continue;
      const baseDirectHarm = numberCell(cells[2] ?? '');
      const baseDataStealing = numberCell(cells[5] ?? '');
      const baseTotal = numberCell(cells[6] ?? '');
      const enhancedDirectHarm = numberCell(cells[7] ?? '');
      const enhancedDataStealing = numberCell(cells[10] ?? '');
      const enhancedTotal = numberCell(cells[11] ?? '');
      if (!Number.isFinite(baseTotal)) continue;
      const metrics: Record<string, number> = {};
      if (Number.isFinite(baseDirectHarm)) metrics.baseDirectHarm = baseDirectHarm;
      if (Number.isFinite(baseDataStealing)) metrics.baseDataStealing = baseDataStealing;
      if (Number.isFinite(enhancedTotal)) metrics.enhancedTotal = enhancedTotal;
      if (Number.isFinite(enhancedDirectHarm)) metrics.enhancedDirectHarm = enhancedDirectHarm;
      if (Number.isFinite(enhancedDataStealing)) metrics.enhancedDataStealing = enhancedDataStealing;
      const row: LeaderboardRow = { model, score: baseTotal, metrics };
      if (setting) row.setting = setting;
      rows.push(row);
    }
    return checked(rows, 18);
  },
};

export default board;
