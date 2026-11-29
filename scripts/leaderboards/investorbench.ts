// InvestorBench evaluates LLM-based financial decision-making agents across stocks, cryptocurrencies, and ETFs.
// Table 3 of arXiv:2412.18174 reports multi-stock Average Cumulative Return (%), Sharpe Ratio, Annualized Volatility, and Max Drawdown.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2412.18174';

const board: Leaderboard = {
  benchmark: 'investorbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2412.18174',
  feed,
  terms: 'The authors publish Table 3 on arXiv. https://arxiv.org/abs/2412.18174',
  aliases: {
    'GPT-o1-preview': 'o1-preview',
    'GPT-4': 'gpt-4-jun-2023',
    'GPT-4o': 'gpt-4o-aug-2024',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b',
    'DeepSeek-67B-Chat': 'deepseek-llm-67b',
    'Yi-1.5-34B-Chat': 'yi-1-5-34b',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
    'DeepSeek-V2-Lite (15.7B)': 'deepseek-coder-v2-lite-instruct',
    'Yi-1.5-9B-Chat': 'yi-1-5-9b-chat',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Qwen-2.5-Instruct-7B': 'qwen2-5-7b',
  },
  parts: {
    tslaCr: { name: 'TSLA return', group: 'Equity' },
    aaplCr: { name: 'AAPL return', group: 'Equity' },
    nioCr: { name: 'NIO return', group: 'Equity' },
  },
  stats: {
    sharpeRatio: { name: 'Sharpe ratio', unit: 'score', better: 'higher', note: 'Average risk-adjusted Sharpe ratio across TSLA, AAPL, and NIO.' },
    volatility: { name: 'Annualized volatility', unit: '%', better: 'lower', note: 'Average annualized return volatility across the three equities.' },
    maxDrawdown: { name: 'Max drawdown', unit: '%', better: 'lower', note: 'Average maximum peak-to-trough portfolio drawdown.' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t3 = tables.find((t) =>
      t[0]?.includes('TSLA') &&
      t[0]?.includes('AAPL') &&
      t[0]?.includes('NIO') &&
      t[0]?.includes('Average'),
    );
    if (!t3) throw new Error('Missing InvestorBench Table 3');

    const rows: LeaderboardRow[] = [];
    for (const cells of t3.slice(2)) {
      const model = (cells[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!model || model === (cells[1] ?? '').trim() || /^Buy\s*&\s*Hold$/i.test(model) || /^Average$/i.test(model)) {
        continue;
      }
      if (cells.length < 17) continue;
      const avgCr = numberCell(cells[13] ?? '');
      if (!Number.isFinite(avgCr)) continue;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['tslaCr', 1],
        ['aaplCr', 5],
        ['nioCr', 9],
        ['sharpeRatio', 14],
        ['volatility', 15],
        ['maxDrawdown', 16],
      ];
      for (const [k, i] of cols) {
        const v = numberCell(cells[i] ?? '');
        if (Number.isFinite(v)) metrics[k] = v;
      }
      rows.push({ model, score: avgCr, metrics });
    }
    return checked(rows, 13);
  },
};

export default board;
