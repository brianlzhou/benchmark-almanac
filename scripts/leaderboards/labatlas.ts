// Version 1, Tables 1, 4 and 24. Read only the published agent aggregates.
import type { Leaderboard } from './types.ts';
import { tables } from '../lib/html.ts';
import { checkedArticle } from '../lib/boards/checked-arxiv-article.ts';
import { numberCell } from '../lib/boards/arxiv-throttled.ts';

const feed = 'https://arxiv.org/html/2612.35038v1';
const link = feed + '#S3.T1';
const groups = {
  handSingle: ['Single arm, dexterous hands', 4],
  handDual: ['Dual arm, dexterous hands', 13],
  gripperSingle: ['Single arm, grippers', 9],
  gripperDual: ['Dual arm, grippers', 19],
} as const;
const parts: NonNullable<Leaderboard['parts']> = {};
const stats: NonNullable<Leaderboard['stats']> = {
  gcr: { name: 'Global completion rate (GCR)', unit: '%', better: 'higher', note: 'Each of the 353 criteria carries equal weight.' },
  mcr: { name: 'Mean completion rate (MCR)', unit: '%', better: 'higher', note: 'The authors average the fraction of criteria met in each experiment, weighting all 45 experiments equally.' },
  complete: { name: 'Complete experiments', unit: 'count', better: 'higher', note: 'The agent met every criterion in each of these experiments.' },
  met: { name: 'Criteria met', unit: 'count', better: 'higher', note: 'Out of 353.' },
  noCutoff: { name: 'Incomplete trials without a cutoff', unit: 'count' },
  timeLimit: { name: 'Incomplete trials at the time limit', unit: 'count' },
  stepLimit: { name: 'Incomplete trials at the step limit', unit: 'count' },
  noReset: { name: 'Completed trials without a reset', unit: 'count' },
  oneReset: { name: 'Completed trials with one reset', unit: 'count' },
  twoResets: { name: 'Completed trials with two resets', unit: 'count' },
};
for (const [key, [name, n]] of Object.entries(groups)) {
  parts[key] = { name, group: 'Robot configuration', note: 'Complete success across ' + n + ' experiments.' };
  stats[key + 'Mcr'] = { name: name + ' · MCR', unit: '%', better: 'higher', note: 'Mean completion across ' + n + ' experiments.' };
}
function rate(cell: string, denominator: number) {
  const hit = /^(\d+\.\d) \((\d+)\/(\d+)\)$/.exec(cell);
  if (!hit || Number(hit[3]) !== denominator || Number(hit[2]) > denominator ||
      Math.abs(Number(hit[1]) * denominator - 100 * Number(hit[2])) > 0.05 * denominator + 1e-9)
    throw Error('LabAtlas percentage and count disagree');
  return [Number(hit[1]), Number(hit[2])];
}
const board: Leaderboard = {
  benchmark: 'labatlas',
  url: link,
  feed,
  static: 'paper',
  terms: 'The authors report these aggregate results in arXiv:2612.35038v1 under the arXiv non-exclusive distribution license.',
  headline: 'Complete success rate (CSR) counts experiments where the agent met every criterion. The authors report percentages over 45 simulated experiments, with one trial per experiment at high reasoning effort.',
  harnesses: 'system',
  parts,
  stats,
  aliases: { 'Opus 5.5': 'claude-opus-5-5' },
  async fetch() {
    const article = await checkedArticle(feed, 'eeb244181daca480a46070be3d3df420562bbea5f1fa11068aeb8e8b6c177d85');
    function rows(id: string, headers: number, width: number, footers = 0) {
      const fragment = article.split('<figure id="' + id + '"');
      if (fragment.length !== 2) throw Error('Missing or repeated LabAtlas table ' + id);
      const [table] = tables(fragment[1].split('</figure>')[0]);
      const values = table.slice(headers, headers + 8).map(row => row.map(cell => cell.text));
      if (table.length !== headers + 8 + footers || values.some(row => row.length !== width))
        throw Error('Changed LabAtlas grid ' + id);
      return values;
    }
    const main = rows('S3.T1', 1, 6);
    const split = rows('S3.T4', 3, 9);
    const trials = rows('A4.T24', 2, 7, 1);
    if (new Set(main.map(row => row[0])).size !== 8) throw Error('Repeated LabAtlas agent');
    return main.map(([label, harness, effort, csrCell, gcrCell, mcrCell], i) => {
      if (split[i][0] !== label || trials[i][0] !== label || effort !== 'High') throw Error('Changed LabAtlas agent or effort');
      const [score, complete] = rate(csrCell, 45);
      const [gcr, met] = rate(gcrCell, 353);
      const [noCutoff, timeLimit, stepLimit, noReset, oneReset, twoResets] = trials[i].slice(1).map(numberCell);
      if (noReset + oneReset + twoResets !== complete || noCutoff + timeLimit + stepLimit + complete !== 45)
        throw Error('LabAtlas trial counts disagree');
      const metrics: Record<string, number> = {
        gcr, mcr: numberCell(mcrCell), complete, met, noCutoff, timeLimit, stepLimit, noReset, oneReset, twoResets,
      };
      Object.keys(groups).forEach((key, j) => {
        metrics[key] = numberCell(split[i][1 + 2 * j]);
        metrics[key + 'Mcr'] = numberCell(split[i][2 + 2 * j]);
      });
      // Keep the published undated Flash name. Never infer a later snapshot from the paper date.
      return { model: label, harness, setting: 'High reasoning effort, one trial per experiment', trials: 1, score, metrics, link };
    });
  },
};
export default board;
