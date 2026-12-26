import type { Leaderboard } from './types.ts';
import { agrees, check, download, join, number, row, source, stats, table, zero, type Fields } from '../lib/boards/spring-prompt.ts';

export const fields: Fields = {
  score: ['score', 'overall score', 'score out of 100', 'higher'],
  roi: ['profitPerDollar', 'return on ad spend', 'profit per $1 spent', 'higher'],
  overspend_months: ['monthsOverBudget', 'months over budget', 'months of 12', 'lower'],
  profit: ['profit', 'contribution profit', 'simulated US dollars', 'higher'],
  business_score: ['businessScore', 'business score', 'score out of 100', 'higher'],
  planning_score: ['planningScore', 'planning score', 'score out of 100', 'higher'],
  persona_score: ['audienceScore', 'audience score', 'score out of 100', 'higher'],
  behavioral_score: ['consistencyScore', 'consistency score', 'score out of 100', 'higher'],
  run_cost: ['cost', 'cost of a run', 'US dollars', 'lower'],
};

const schema = { '': { title: 'ROASBench', fields } };
const header = '#|Model|Score score out of 100, higher is better|Profit simulated US dollars|Profit per $1 spent profit per $1 spent|' +
  'Months over budget months of 12|Cost of a run US dollars|Months losing money months of 12 with negative return';

const board: Leaderboard = {
  ...source('roasbench'), costPer: 'run',
  chart: {
    title: 'Score against the cost of a run',
    x: { key: 'cost', label: 'Cost of a run', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Overall score', better: 'higher' },
    note: 'The score covers a 12-month simulation. The cost covers one run.',
  },
  stats: {
    ...stats(fields), reportedZeroCost: zero,
    profitPerDollar: { name: 'Profit per $1 spent', unit: 'usd', better: 'higher' },
    monthsLosingMoney: { name: 'Months losing money', unit: 'count', better: 'lower', note: 'Months with negative return out of 12.' },
  },
  async fetch() {
    const { scopes } = await download(board, 'roasbench', schema,
      'The overall score covers business results, consistency, audience and planning across twelve months.');
    const entries = join(await table(board.url + '?settings=all', header), scopes['']);
    let months = 0;
    const rows = entries.map(({ g, cells }) => {
      const v = g.v;
      // Each of the four published components and the total can round by 0.005.
      const weighted = 0.50 * v.businessScore + 0.20 * v.consistencyScore + 0.18 * v.audienceScore + 0.12 * v.planningScore;
      check(Math.abs(weighted - v.score) <= 0.01000001, 'ROAS weights');
      check(cells.length === 8 && agrees(cells[3], v.profit) && agrees(cells[4], v.profitPerDollar) &&
        Number.isInteger(v.monthsOverBudget) && v.monthsOverBudget <= 12 && agrees(cells[5], v.monthsOverBudget) &&
        agrees(cells[6], v.cost), 'ROAS outcomes');
      const losing = number(cells[7]);
      if (losing !== undefined) {
        check(Number.isInteger(losing) && losing >= 0 && losing <= 12, 'months losing money');
        v.monthsLosingMoney = losing;
        months++;
      }
      return row(g, '2026-10-19');
    });
    check(months >= 27, 'lost ROAS month counts');
    return rows;
  },
};
export default board;
