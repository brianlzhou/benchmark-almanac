import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import type { Leaderboard } from './types.ts';

const feed = 'https://sakana.ai/sakana-code-release/';
const parts = {
  terminal4: 'Terminal-Bench 4.0 (in-harness)',
  deepSwe: 'DeepSWE',
  terminal21: 'Terminal-Bench 2.1',
  sweBenchPro: 'SWE-Bench Pro',
  sweAtlasQna: 'SWE-Atlas-QnA',
};
const expected = [
  'Harness + model (effort)',
  ...Object.values(parts),
  'SWE-PolyBench Verified (reference only, not in average)',
  'Average of 5 (%)',
  'Cost per task (USD, all trials on 6 benchmarks)',
];

function percent(s: string) {
  if (!/^\d{1,3}\.\d$/.test(s) || Number(s) > 100) throw new Error('Sakana: invalid percentage');
  return Number(s);
}

const board: Leaderboard = {
  benchmark: 'sakana-code-harness-comparison',
  harnesses: 'system',
  static: 'paper',
  url: feed + '#sakana-code-vs.-other-coding-agents',
  feed,
  terms: 'Sakana AI publishes aggregate comparison tables in its public release report. This reader uses the English harness table.',
  headline:
    'Sakana reports the unweighted mean of five benchmark scores. Each setup ran three trials per task on four benchmarks and one on SWE-Atlas-QnA. Costs cover six benchmarks, including SWE-PolyBench Verified.',
  parts,
  stats: {
    sixTaskCost: {
      name: 'Cost per task across six benchmarks',
      unit: 'usd',
      better: 'lower',
      note: 'Total spend divided by trials, including SWE-PolyBench Verified. Sakana excludes SWE-Atlas judge calls.',
    },
  },
  async fetch() {
    const report = await fetchText(feed);
    const doc = text(report);
    const matches = tables(report).filter((t) => t[0]?.[0]?.text === expected[0]);
    if (matches.length !== 1 || matches[0].length !== 11 ||
        !doc.includes('The average is the unweighted mean of the five benchmarks.') ||
        !doc.includes('three trials per task on Terminal-Bench 4.0, DeepSWE, Terminal-Bench 2.1 and SWE-Bench Pro') ||
        !doc.includes('one trial per task on SWE-Atlas-QnA') ||
        !doc.includes('Atlas judge calls excluded') || !doc.includes('the number of trials'))
      throw new Error('Sakana: harness table or trial protocol changed');
    const [head, ...rows] = matches[0];
    if (head.length !== expected.length || head.some((c, i) => c.text !== expected[i]))
      throw new Error('Sakana: harness columns changed');

    const seen = new Set<string>();
    return rows.map((row) => {
      const cells = row.map((c) => c.text);
      const config = /^(Sakana Code|Codex|Pi) \+ (Fugu Max v2|GPT-6\.2 Sol) \((high|xhigh)\)$/.exec(cells[0]);
      if (cells.length !== expected.length || !config || seen.has(cells[0]) ||
          (config[1] === 'Pi' && config[2] !== 'Fugu Max v2'))
        throw new Error('Sakana: unexpected harness, model or effort');
      seen.add(cells[0]);
      const [, harness, model, setting] = config;
      const metrics: Record<string, number> = {};
      Object.keys(parts).forEach((key, i) => { metrics[key] = percent(cells[i + 1]); });
      // The authors excluded column 6 because some agents could download the reference fix.
      percent(cells[6]); // Validate the reference column but keep it in the separate table only.
      // Preserve the printed average. Rounding each component and the average can differ by 0.1.
      const score = percent(cells[7]);
      if (Math.abs(Object.values(metrics).reduce((sum, v) => sum + v, 0) / 5 - score) > 0.100001)
        throw new Error('Sakana: average disagrees with the five published components');
      if (cells[8] !== 'not measured') {
        if (!/^\d+\.\d{2}$/.test(cells[8]) || !Number.isFinite(Number(cells[8])))
          throw new Error('Sakana: invalid cost per task');
        metrics.sixTaskCost = Number(cells[8]);
      } else if (cells[0] !== 'Sakana Code + GPT-6.2 Sol (high)') {
        throw new Error('Sakana: missing cost per task');
      }
      return { harness, model, setting, score, metrics };
    });
  },
};

export default board;
