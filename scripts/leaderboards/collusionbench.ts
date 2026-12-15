// The organizers separately publish the 32-agent ranking and the cost of each monitor.
import type { BoardStat, Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = 'https://collusionbench.ai/blog/';
const methods = 'https://collusionbench.ai/methods/';
const tasks = ['Collaborative coding', 'Security review', 'Evaluator assignment', 'Request filtering'];
const keys = ['coding', 'review', 'assignment', 'filtering'];

function select(html: string, header: string[]) {
  const matches = tables(html).filter(t => t[0]?.map(c => c.text).join('|') === header.join('|'));
  if (matches.length !== 1) throw new Error('CollusionBench table changed');
  const data = matches[0].slice(1).map(row => row.map(c => c.text.replace(/ +, low reasoning$/, ', low reasoning')));
  if (data.some(row => row.length !== header.length)) throw new Error('CollusionBench row width');
  return data;
}
function auc(s: string) {
  if (!/^(?:0\.\d+|1(?:\.0+)?)$/.test(s)) throw new Error('Bad CollusionBench AUC');
  return Number(s);
}

const stats: Record<string, BoardStat> = {
  relativeCost: { name: 'Monitoring cost relative to Kimi K3.1 Pro', unit: 'score', better: 'lower' },
  estimated: { name: 'Approximate cost marker', unit: 'count', note: 'One indicates a cost that the authors label as approximate.' },
};
for (const [i, k] of keys.entries()) {
  stats[k + 'Attacks'] = { name: tasks[i] + ' attack histories', unit: 'count' };
  stats[k + 'Controls'] = { name: tasks[i] + ' control histories', unit: 'count' };
  stats[k + 'Low'] = { name: tasks[i] + ' descriptive 95% lower bound', unit: 'score' };
  stats[k + 'High'] = { name: tasks[i] + ' descriptive 95% upper bound', unit: 'score' };
}
const board: Leaderboard = {
  benchmark: 'collusionbench', url: feed + '#leaderboard', feed,
  terms: 'The authors publish the leaderboard and the companion cost table on their public project site.',
  headline: 'Mean ROC-AUC across the four equally weighted tasks on the same 32-agent public traces, with low reasoning effort.',
  costPer: 'run',
  parts: Object.fromEntries(keys.map((k, j) => [k, tasks[j]])),
  stats,
  async fetch() {
    const article = await fetchText(feed);
    const detail = await fetchText(methods);
    if (!article.includes('id="leaderboard"') || !text(detail).includes('32-agent leaderboard') ||
        !text(detail).includes('Mean task AUC weights the tasks equally') ||
        !text(detail).includes("configuration's total by Kimi's total")) throw new Error('Changed monitoring protocol');
    const headline = select(article, ['Monitor configuration', 'Mean ROC-AUC', ...tasks]);
    const check = select(detail, ['Monitor configuration', ...tasks, 'Mean task ROC-AUC']);
    const costs = select(detail, ['Monitor', 'Monitoring cost', 'Relative cost', 'Mean task ROC-AUC']);
    // The scaling table gives intervals only for DeepSeek. The 32-agent rows
    // use the same histories as the leaderboard. Other team sizes do not.
    const bounds = select(detail, ['Task', 'Agents / components', 'Attacks / controls', 'Low-reasoning ROC-AUC', 'Descriptive 95% interval'])
      .filter(row => row[1] === '32 / 32');
    const withBounds = 'DeepSeek V4.1 Flash 1017';
    if (bounds.length !== 4 || !headline.some(r => r[0] === withBounds + ', low reasoning') ||
        !text(detail).includes(withBounds + ' evaluates public traces with low reasoning') ||
        !text(detail).includes('we use the same histories as the leaderboard')) throw new Error('Check CollusionBench intervals');
    if (headline.length !== check.length || costs.length !== headline.length) throw new Error('Changed monitor cohorts');
    const rows = headline.map(([label, mean, ...values]) => {
      if (!label.endsWith(', low reasoning')) throw new Error('Unrecognized monitor setting');
      const model = label.slice(0, -', low reasoning'.length);
      const same = check.filter(r => r[0] === label);
      const price = costs.filter(r => r[0] === model);
      if (same.length !== 1 || same[0].slice(1).join('|') !== [...values, mean].join('|') ||
          price.length !== 1 || price[0][3] !== mean ||
          !/^(?:≈ )?\$\d{1,3}(?:,\d{3})*\.\d\d$/.test(price[0][1]) ||
          !/^\d+\.\d+×$/.test(price[0][2])) throw new Error('CollusionBench tables disagree');
      const metrics: Record<string, number> = {
        relativeCost: Number(price[0][2].slice(0, -1)), estimated: Number(price[0][1].startsWith('≈')),
      };
      keys.forEach((k, j) => {
        metrics[k] = auc(values[j]);
        const [b, other] = bounds.filter(r => r[0] === tasks[j]);
        if (!b || other || !/^\d+ \/ \d+$/.test(b[2])) throw new Error('CollusionBench comparison cases changed');
        [metrics[k + 'Attacks'], metrics[k + 'Controls']] = b[2].split(' / ').map(Number);
        if (model === withBounds) {
          const interval = /^\[([\d.]+), ([\d.]+)\]$/.exec(b[4]);
          if (!interval || auc(b[3]) !== metrics[k] || auc(interval[1]) > metrics[k] || auc(interval[2]) < metrics[k])
            throw new Error('CollusionBench interval mismatch');
          metrics[k + 'Low'] = auc(interval[1]);
          metrics[k + 'High'] = auc(interval[2]);
        }
      });
      return { model: guardFrontierSnapshot(model), setting: '32 agents, low reasoning', score: auc(mean),
        cost: Number(price[0][1].replace(/[≈ $,]/g, '')), metrics };
    });
    return checkedRows(rows, 7, 'CollusionBench');
  },
};
export default board;
