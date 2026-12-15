// CASP's all-groups GDT_TS ranking mixes human-expert and server tracks. The
// public group directory identifies the automated servers. Require all 92 domains.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const base = 'https://predictioncenter.org/casp14/';
const url = base + 'zscores_final.cgi';
const groups = base + 'docs.cgi?view=groupsbyname';

function grid(html: string) {
  const table = html.match(/<table[^>]+id="table_results"[\s\S]+?<\/table>/)?.[0];
  if (!table) throw new Error('CASP14: missing results table');
  return tables(table)[0].map((row) => row.map((c) => c.text));
}

const board: Leaderboard = {
  benchmark: 'casp14', url, feed: url,
  terms: 'The Prediction Center publishes rankings and group types on public CASP14 pages with no robots.txt restriction on these tables.',
  headline: 'Sum of positive GDT_TS z-scores for first predictions on all 92 shared domains. Only automated servers with complete coverage appear here.',
  stats: {
    submittedModels: { name: 'TS models submitted on regular targets', unit: 'count',
      note: 'All regular-target TS predictions in the group directory. The ranking uses first predictions only.' },
    submittedTargets: { name: 'Regular targets with TS submissions', unit: 'count',
      note: 'The directory counts targets, while scoring counts domains.' },
    rankSumNegative: { name: 'All-group rank by sum (Z > −2)', unit: 'count', better: 'lower' },
    rankMeanNegative: { name: 'All-group rank by mean (Z > −2)', unit: 'count', better: 'lower' },
    rankSumPositive: { name: 'All-group rank by sum (Z > 0)', unit: 'count', better: 'lower' },
    rankMeanPositive: { name: 'All-group rank by mean (Z > 0)', unit: 'count', better: 'lower' },
    meanZ: { name: 'Mean z-score with a floor of zero', unit: 'score', better: 'higher' },
    sumNegative: { name: 'Sum of z-scores with a floor of −2', unit: 'score', better: 'higher' },
    meanNegative: { name: 'Mean z-score with a floor of −2', unit: 'score', better: 'higher' },
    domains: { name: 'Domains evaluated', unit: 'count' },
  },
  async fetch() {
    const html = await fetchText(url);
    const [head, ...scores] = grid(html);
    if (!text(html).includes('analysis of zscores for GDT_TS') || !html.includes('value="first" checked="checked"') ||
        !html.includes('value="all" checked="checked"') || head[8] !== 'SUM Zscore (>0.0)' || head[10] !== 'AVG Zscore (>0.0)' ||
        head[4] !== 'SUM Zscore (>-2.0)' || head[6] !== 'AVG Zscore (>-2.0)' || scores.length < 146) {
      throw new Error('CASP14: expected the complete all-groups GDT_TS table');
    }
    const [cols, ...entries] = grid(await fetchText(groups));
    if (cols.slice(0, 3).join('|') !== 'Group Name|Group #|Type') throw new Error('CASP14: group types missing');
    if (cols[4].trim() !== 'Submitted predictions' ||
        [5, 7, 9, 11].some(i => head[i] !== 'Rank ' + head[i - 1])) throw new Error('CASP14: changed count or rank headers');
    const byCode = new Map(entries.map(([name, id, type, , submitted]) => [id, { name, type, submitted }]));
    if (byCode.size !== entries.length) throw new Error('CASP14: duplicate group number');
    const rows: LeaderboardRow[] = [];
    for (const cells of scores) {
      const [, id, name, count] = cells;
      const entry = byCode.get(id);
      if (entry?.name !== name || cells.length !== 12 || !/^\d+$/.test(count) || Number(count) > 92) {
        throw new Error('CASP14: unexpected group or domain count');
      }
      if (!['Server', 'Server-E'].includes(entry.type) || Number(count) !== 92) continue;
      const [sumNegative, meanNegative, score, meanZ] = [4, 6, 8, 10].map((i) => {
        if (!cells[i] || !Number.isFinite(+cells[i])) throw new Error('CASP14: invalid z-score');
        return +cells[i];
      });
      if (score < 0 || score < sumNegative || Math.abs(score / 92 - meanZ) > 0.0001 ||
          Math.abs(sumNegative / 92 - meanNegative) > 0.0001) throw new Error('CASP14: inconsistent mean for ' + name);
      // The group directory also lists other tracks. Never add their counts to this TS evaluation.
      const regular = [...entry.submitted.matchAll(/TS\(regular targets\):\s*(\d+) models for (\d+) targets/g)];
      if (regular.length !== 1 || [5, 7, 9, 11].some(i => !/^\d+$/.test(cells[i]))) {
        throw new Error('CASP14: missing regular TS counts or ranks');
      }
      rows.push({ model: name, submitter: name, setting: entry.type, score, metrics: {
        meanZ, sumNegative, meanNegative, domains: 92,
        submittedModels: +regular[0][1], submittedTargets: +regular[0][2],
        rankSumNegative: +cells[5], rankMeanNegative: +cells[7], rankSumPositive: +cells[9], rankMeanPositive: +cells[11],
      } });
    }
    return verifyRows(rows, 33, 'CASP14');
  },
};
export default board;
