// Microsoft SentinelBench, main six conditions. Table 4 reports success rates as 0–1 fractions.
// Tables 5–6 and the cost comparison in Section 4.2.2 describe the same runs.
// Exclude the stretched-time study in Table 7.
import type { Leaderboard } from './types.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { numberCell, paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { guardW4Snapshot } from '../lib/boards/lb-w4-hf-util.ts';

const feed = 'https://arxiv.org/html/2606.05342';
const parts = ['No-op', 'Passive', 'Active', 'Absolute', 'Relative'];
const calls = ['Mean', 'Median', 'Q1', 'Q3', 'Min', 'Max'];
const conditions = ['GPT-5.4', 'GPT-4o', 'Qwen 3.5:9b'];

function table(html: string, anchor: string, title: string, columns: string[]) {
  const section = html.split(`id="${anchor}"`);
  if (section.length !== 2) throw new Error(`Missing or duplicate SentinelBench ${anchor}`);
  const tables = paperTables(section[1].split('</figure>')[0]);
  if (tables.length !== 1) throw new Error(`SentinelBench table changed: ${anchor}`);
  const [top, head, ...data] = grid(tables[0]);
  if (top[1] !== title || head.join('|') !== ['Condition', ...columns].join('|') ||
      data.length !== 6 || data.some(row => row.length !== head.length) || new Set(data.map(r => r[0])).size !== 6) {
    throw new Error(`Invalid SentinelBench columns or conditions: ${anchor}`);
  }
  return new Map(data.map(([name, ...cells]) => [name, cells]));
}

function medianCosts(html: string) {
  // Prices appear in pairs, sleep first and wait_for second, in the order GPT-5.4, GPT-4o, Qwen.
  const para = html.split('id="S4.SS2.SSS2.p2.1"')[1]?.split('</p>')[0] ?? '';
  const amounts = [...para.matchAll(/alttext="\\\$(\d+\.\d+)"/g)].map(m => Number(m[1]));
  if (!/With GPT-5\.4, the median task cost is[\s\S]*?>sleep<[\s\S]*?>wait_for</.test(para) ||
      !/GPT-4o and Qwen 3\.5:9B, respectively/.test(para) || amounts.length !== 6) {
    throw new Error('SentinelBench median cost comparison changed');
  }
  return amounts;
}

const board: Leaderboard = {
  benchmark: 'sentinelbench',
  url: feed + '#S4.T4', feed, terms: PAPER_TERMS, static: 'paper',
  parts: Object.fromEntries(parts.map((name, i) => [name, { name, group: i < 3 ? 'Action requirement' : 'Criterion type' }])),
  stats: {
    ...Object.fromEntries(calls.map(label => ['calls' + label, { name: `Tool calls (${label.toLowerCase()})`, unit: 'count', better: 'lower' as const }])),
    reactionMean: { name: 'Mean reaction time', unit: 'seconds', better: 'lower', note: 'Successful tasks requiring action only.' },
    reactionMedian: { name: 'Median reaction time', unit: 'seconds', better: 'lower', note: 'Successful tasks requiring action only.' },
    medianCost: { name: 'Median task cost', unit: 'usd', better: 'lower', note: 'Based on API prices on May 15, 2026.' },
  },
  aliases: { 'Qwen 3.5:9b': 'qwen3-5-9b' },
  async fetch() {
    const html = await paperHtml(feed);
    const rates = table(html, 'S4.T4', 'Overall', ['Success Rate', ...parts]);
    const counts = table(html, 'S4.T5', 'Number of Tool Calls', calls);
    const times = table(html, 'S4.T6', 'Reaction Time in Seconds', ['Mean', 'Median']);
    const costs = medianCosts(html);
    return checked(Array.from(rates, ([key, entries]) => {
      const [name, tool] = key.split(', ');
      const index = conditions.indexOf(name);
      if (index < 0 || !['sleep', 'wait_for'].includes(tool) || key !== `${name}, ${tool}` || !counts.has(key) || !times.has(key)) {
        throw new Error(`Unexpected SentinelBench condition: ${key}`);
      }
      const [score, ...values] = entries.map(numberCell);
      const callValues = counts.get(key)!.map(numberCell);
      const reaction = times.get(key)!.map(s => {
        if (!s.endsWith(' s')) throw new Error('SentinelBench time unit changed');
        return numberCell(s.slice(0, -2));
      });
      if ([score, ...values].some(x => x < 0 || x > 1) || [...callValues, ...reaction].some(x => x < 0)) {
        throw new Error('SentinelBench measurement out of range');
      }
      const metrics: Record<string, number> = {
        reactionMean: reaction[0], reactionMedian: reaction[1],
        medianCost: costs[2 * index + (tool === 'sleep' ? 0 : 1)],
      };
      parts.forEach((label, i) => { metrics[label] = values[i]; });
      calls.forEach((label, i) => { metrics['calls' + label] = callValues[i]; });
      const setting = name === 'GPT-5.4' ? `${tool}, low reasoning` : tool;
      return { model: guardW4Snapshot(name), setting, score, metrics };
    }), 6);
  },
};

export default board;
