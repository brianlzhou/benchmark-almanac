// TokenWave REE. Match the visible model and harness table to the JSON that powers
// the site's figures. Read only aggregate results. The paper supplies the further
// breakdown by problem type and modality and the score/token correlation.
import type { Leaderboard, LeaderboardRow, BoardPart, BoardStat } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { parseHtmlTables } from '../lib/boards/np-r2-tables.ts';

const url = 'https://tokenwave-ai.github.io/REE/ree/';
const bundle = '/REE/_next/static/chunks/3h_jowp38r7l_.js';
const agents = [
  ['opus55', 'Claude Opus 5.5', 'Claude Code'],
  ['sol61', 'GPT-6.1 Sol', 'Codex'],
  ['glm53', 'GLM-5.3', 'Claude Code'],
  ['grok47', 'Grok 4.7', 'Claude Code'],
] as const;
const areas = [
  ['mathematics', 'Mathematics & Computing'],
  ['physical', 'Physical Sciences & Engineering'],
  ['life', 'Life & Health Sciences'],
  ['earth', 'Earth & Environmental Sciences'],
  ['language', 'Language, Society & Culture'],
];
const domains = [
  ['planning', 'Operations research & planning'],
  ['algorithms', 'Algorithms & discrete mathematics'],
  ['learning', 'Statistical learning & forecasting'],
  ['drawing', 'Geometry & graph drawing'],
  ['reasoning', 'Automated reasoning & games'],
  ['optimisation', 'Continuous & black-box optimisation'],
  ['materials', 'Materials science'],
  ['acoustics', 'Acoustics'],
  ['chemistry', 'Chemistry'],
  ['engineering', 'Engineering & signal processing'],
  ['physics', 'Physics & astronomy'],
  ['biology', 'Molecular biology & genomics'],
  ['clinical', 'Clinical medicine'],
  ['neuroscience', 'Neuroscience'],
  ['water', 'Water, air & climate'],
  ['geophysics', 'Solid earth & geophysics'],
  ['sensing', 'Remote sensing & planetary science'],
  ['linguistics', 'Linguistics'],
  ['science', 'Science of science'],
  ['information', 'Information & knowledge systems'],
  ['stylometry', 'Stylometry & media studies'],
  ['economics', 'Economics, finance & education'],
  ['music', 'Music'],
];
// https://arxiv.org/html/2611.34646, Tables 3 and 6. Score and CI, margin
// and CI, both win rates, median output (k), median total (M), Spearman rho.
const reported: Record<string, number[]> = {
  opus55: [39.6,36.0,43.2,15.2,12.0,18.3,86,72,148.0,21.6,0.2],
  sol61: [38.2,34.2,42.3,13.8,10.3,17.3,81,69,768.0,106.2,0.31],
  glm53: [28.6,25.0,32.3,4.2,0.8,7.5,67,56,268.0,85.9,0.22],
  grok47: [25.3,21.9,28.6,0.9,-3.1,4.7,61,44,101.0,15.0,0.24],
};
// Table 5. Each pair gives mean margin over expert and win rate (%).
// The five area pairs also appear in the website's data.
const groups = [
  ['Regression', 'Regression', 'Problem type'],
  ['InverseProblems', 'Inverse problems', 'Problem type'],
  ['StructuredPrediction', 'Structured prediction', 'Problem type'],
  ['Classification', 'Classification', 'Problem type'],
  ['CombinatorialOptimization', 'Combinatorial optimization', 'Problem type'],
  ['RankingEmbedding', 'Ranking & embedding', 'Problem type'],
  ['ForecastingAndOther', 'Forecasting, continuous opt. and modeling', 'Problem type'],
  ['Signals', 'Signals', 'Data modality'],
  ['Molecules', 'Molecules', 'Data modality'],
  ['Audio', 'Audio', 'Data modality'],
  ['Graphs', 'Graphs', 'Data modality'],
  ['Text', 'Text', 'Data modality'],
  ['Tables', 'Tables', 'Data modality'],
  ['MathematicalInstances', 'Mathematical instances', 'Data modality'],
  ['GeometryImagesSequences', 'Geometry, images and sequences', 'Data modality'],
];
const splits: Record<string, number[]> = {
  opus55: [21.4,95.0,17.9,88.0,16.6,72.0,13.3,100.0,10.0,64.0,5.0,67.0,14.8,100.0,20.4,100.0,18.2,100.0,15.5,89.0,14.7,100.0,14.4,76.0,12.4,94.0,10.2,64.0,17.9,80.0],
  sol61: [16.6,86.0,22.7,88.0,15.2,67.0,12.6,87.0,6.3,71.0,5.0,67.0,16.8,100.0,14.9,92.0,18.0,92.0,15.5,78.0,12.6,80.0,13.0,67.0,11.9,81.0,8.9,79.0,18.0,90.0],
  glm53: [8.4,77.0,4.0,75.0,5.2,67.0,6.7,78.0,-7.0,21.0,-4.0,33.0,8.8,100.0,6.3,77.0,12.3,92.0,8.9,67.0,7.8,100.0,3.7,57.0,1.7,69.0,-1.8,36.0,-0.6,70.0],
  grok47: [9.0,82.0,5.9,75.0,-2.6,61.0,1.8,65.0,-11.6,14.0,-3.4,33.0,3.5,78.0,6.9,77.0,8.1,75.0,-0.5,44.0,5.5,100.0,-1.8,52.0,0.4,75.0,-6.8,21.0,0.6,70.0],
};
const hours = [1, 2, 4, 8, 12];
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  marginOverExpert: { name: 'Margin over expert', unit: 'score', better: 'higher', note: 'Mean score difference relative to the expert baseline.' },
  marginLow: { name: 'Margin over expert, lower 95% bound', unit: 'score' },
  marginHigh: { name: 'Margin over expert, upper 95% bound', unit: 'score' },
  winRate: { name: 'Win rate vs expert', unit: '%', better: 'higher', note: 'Share of problems where the agent outperformed the expert solution.' },
  winRate5: { name: 'Win rate by more than 5 points', unit: '%', better: 'higher' },
  medianOutput: { name: 'Median output tokens per run', unit: 'tokens', better: 'lower' },
  medianTotal: { name: 'Median total tokens per run', unit: 'tokens', better: 'lower', note: 'Includes cached input and output tokens, among runs with token records.' },
  scoreTokenCorrelation: { name: 'Score vs output tokens', unit: 'score', note: 'Spearman correlation across runs with token records.' },
};
for (const [key, name] of areas) parts[key] = { name, group: 'Area' };
for (const [key, name] of domains) parts[key] = { name, group: 'Domain' };
for (const [key, name, group] of [...areas.map(a => [...a, 'Area']), ...groups]) {
  parts[key + 'Margin'] = { name, group: group + ' · margin over expert', unit: 'score', better: 'higher' };
  parts[key + 'Win'] = { name, group: group + ' · win rate vs expert', unit: '%', better: 'higher' };
}
for (const h of hours) stats['share' + h + 'h'] = {
  name: 'Share of final score at ' + h + ' h', unit: '%',
  note: 'Mean score of the last version saved by this hour divided by the mean final score.',
};

type ByModel<T> = Record<string, T>;
type Data = {
  main: ByModel<{score: number; ci: number[]; margin: number; marginCi: number[]; above: number; above5: number}>;
  areas: {name: string; n: number; m: ByModel<{mean: number; margin: number; above: number}>}[];
  domains: {name: string; n: number; mean: ByModel<number>}[];
  curveHours: number[];
  curves: ByModel<number[]>;
  tokens: ByModel<{outK: number; totalM: number}>;
};

function between(n: number, min = 0, max = 100) {
  if (!Number.isFinite(n) || n < min || n > max) throw new Error('REE: invalid aggregate');
  return n;
}

function check(values: number[], expected: number[]) {
  if (values.length !== expected.length || values.some((v, i) => v !== expected[i])) throw new Error('REE: sources disagree');
}

const board: Leaderboard = {
  benchmark: 'ree', static: 'paper', url: url + '#results', feed: url,
  terms: 'TokenWave publishes the aggregate results and charts on the REE project page and in arXiv:2611.34646.',
  reference: ['Claude Code', 'Codex'], stats, parts,
  chart: {
    title: 'Similar scores, different token use',
    x: { key: 'medianOutput', label: 'Median output tokens per run', unit: 'tokens', log: true, better: 'lower' },
    y: { key: 'score', label: 'Mean score', better: 'higher' },
    note: 'Token counts describe the median run among those with records. The scores average all 100 problems.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(url);
    const table = parseHtmlTables(html).find(t => t[0].join('|') === 'Agent|Score [95% CI]|Margin over E [95% CI]|Win rate W|W 5');
    if (!table || table.length !== agents.length + 2 || !html.includes('src="' + bundle + '"')) throw new Error('REE: results page changed');
    const js = await fetchText(new URL(bundle, url).href);
    const found = [...js.matchAll(/JSON\.parse\('(\{"main":\{[^']+})'\)/g)];
    if (found.length !== 1) throw new Error('REE: missing figure data');
    const data = JSON.parse(found[0][1]) as Data;
    check(data.curveHours, hours);
    if (data.areas.length !== areas.length || data.domains.length !== domains.length ||
        [data.areas, data.domains].some(list => list.reduce((n, r) => n + r.n, 0) !== 100)) throw new Error('REE: incomplete breakdown');
    return agents.map(([id, model, harness]) => {
      const cells = table.find(r => r[0] === model + ' ' + harness);
      if (!cells || cells.length !== 5 || !js.includes('key:"' + id + '",name:"' + model + '",harness:"' + harness + '"')) {
        throw new Error('REE: agent identity changed');
      }
      const main = data.main[id], tokens = data.tokens[id], paper = reported[id];
      const result = [main.score, ...main.ci, main.margin, ...main.marginCi, main.above, main.above5];
      check(result, cells.slice(1).flatMap(c => (c.replaceAll('−', '-').match(/[+-]?\d+(?:\.\d+)?/g) ?? []).map(Number)));
      check([...result, tokens.outK, tokens.totalM], paper.slice(0, 10));
      const metrics: Record<string, number> = {
        marginOverExpert: main.margin, marginLow: main.marginCi[0], marginHigh: main.marginCi[1],
        winRate: main.above, winRate5: main.above5, medianOutput: tokens.outK * 1000,
        medianTotal: tokens.totalM * 1_000_000, scoreTokenCorrelation: paper[10],
      };
      for (const [key, name] of areas) {
        const row = data.areas.find(r => r.name === name)?.m[id];
        if (!row) throw new Error('REE: missing area ' + name);
        metrics[key] = between(row.mean);
        metrics[key + 'Margin'] = between(row.margin, -100);
        metrics[key + 'Win'] = between(row.above);
      }
      for (const [key, name] of domains) {
        const row = data.domains.find(r => r.name === name);
        if (!row) throw new Error('REE: missing domain ' + name);
        metrics[key] = between(row.mean[id]);
      }
      groups.forEach(([key], i) => {
        metrics[key + 'Margin'] = between(splits[id][2 * i], -100);
        metrics[key + 'Win'] = between(splits[id][2 * i + 1]);
      });
      hours.forEach((h, i) => { metrics['share' + h + 'h'] = between(data.curves[id][i]); });
      if (metrics.share12h !== 100) throw new Error('REE: final score share changed');
      return { model, harness, score: main.score, low: main.ci[0], high: main.ci[1], trials: 1, metrics };
    });
  },
};
export default board;
