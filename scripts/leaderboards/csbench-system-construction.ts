import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/np-ax2-tables.ts';

const FEED = 'https://csbench-sia.github.io/';
const groups = ['system', 'ai', 'application', 'others'];
const titles = ['System', 'AI', 'Application', 'Others', 'Overall'];
// The site added two models and changed GPT-5.2 in 1052578976e on May 25,
// retaining the earlier headings. The three updated entries reproduce with
// Table 12's counts and data/csbench-dataset-rows-v2.json. The remaining
// entries and all 32 overall pass@k values reproduce with the old counts.
const current = [46, 30, 19, 5];
const earlier = [48, 28, 19, 5];
const topics: [string, string, number][] = [
  ['operatingSystem','Operating System',12],
  ['systemFundamentals','System Fundamentals',9],
  ['systemSecurity','System Security',6],
  ['computerNetwork','Computer Network',5],
  ['parallelDistributed','Parallel & Distributed System',5],
  ['computerArchitecture','Computer Architecture',4],
  ['databaseSystem','Database System',4],
  ['compiler','Compiler',1],
  ['deepLearning','Deep Learning',13],
  ['machineLearning','Machine Learning',9],
  ['introAI','Introductory AI',6],
  ['machineLearningSystem','Machine Learning System',2],
  ['webDevelopment','Web Development',7],
  ['dataStructures','Data Structure & Algorithm',4],
  ['programmingFundamentals','Programming Fundamentals',4],
  ['dataScience','Data Science',3],
  ['softwareEngineering','Software Engineering',1],
  ['computerGraphics','Computer Graphics',3],
  ['mathematics','Mathematics',2],
];
const errors: [string, string][] = [
  ['rootCause','Failed to Locate Root Cause'],
  ['stoppedEarly','Stopped Too Early'],
  ['compilation','Compilation Error'],
  ['requirements','Missing Requirements'],
  ['toolFormat','Tool-call Format Error'],
  ['runtime','Runtime Error'],
];

// arXiv:2611.39717, CC BY 4.0. Archived HTML SHA-256
// 7dbb86d25ec6684f721f7df2efa707ec59ab2eb90ad3f012c2b2ff3257d2b511.
// Table 2 (four groups and overall) and Table 3 (19 topics) give mean / SD
// pairs. Tables 4, 6, 7 and 14 supply the named diagnostics and prices.
type Metrics = Record<string, number>;
type Run = LeaderboardRow & { metrics: Metrics };
const paper: [string, number[], number[], Metrics][] = [
  ['GPT-5.2',[34.78,3.44,70,2.36,77.63,7.78,75,16.58,55.5,2.06],[37.5,9.32,19.44,9.21,50,0,60,0,20,14.14,31.25,10.83,31.25,27.24,25,43.3,71.15,8.38,94.44,5.56,50,11.79,12.5,21.65,85.71,14.29,93.75,10.83,50,17.68,66.67,0,100,0,58.33,27.64,100,0],{'rootCause': 52,'stoppedEarly': 37,'compilation': 28,'annotated': 165,'parsed': 385,'taskNormalized': 76.34,'perTest': 85.21,'priceIn': 1.75,'priceOut': 14,'originalPanel': 52.5,'miniSwePanel': 60,'panelChange': 7.5}],
  ['Claude-Sonnet-4.5',[33.7,3.26,46.67,5.27,60.53,2.63,90,10,45.5,0.87],[45.83,4.17,30.56,9.21,54.17,7.22,35,8.66,20,0,31.25,20.73,0,0,0,0,46.15,5.44,72.22,5.56,25,8.33,0,0,75,6.19,81.25,10.83,75,17.68,0,0,0,0,100,0,75,25],{'rootCause': 56,'requirements': 46,'compilation': 25,'annotated': 203,'parsed': 381,'taskNormalized': 76.26,'perTest': 81.8,'priceIn': 3,'priceOut': 15}],
  ['Gemini-3-Pro',[38.59,4.71,35,6.01,46.05,2.28,40,14.14,39,1.22],[27.08,9.08,33.33,11.11,41.67,14.43,50,10,45,8.66,62.5,12.5,43.75,10.83,0,0,36.54,6.38,36.11,16.43,41.67,8.33,0,0,25,6.19,50,17.68,100,0,33.33,0,0,0,50,16.67,25,25],{'stoppedEarly': 75,'requirements': 38,'rootCause': 37,'annotated': 237,'parsed': 390,'taskNormalized': 74.48,'perTest': 75.71,'priceIn': 2,'priceOut': 12}],
  ['DeepSeek-V3.2',[11.41,0.94,29.17,5.95,38.16,7.78,15,16.58,22,1.58],[8.33,5.89,16.67,9.62,4.17,7.22,20,0,20,0,12.5,12.5,0,0,0,0,19.23,8.6,47.22,12.11,33.33,11.79,0,0,17.86,11.85,62.5,12.5,81.25,10.83,8.33,14.43,0,0,25,27.64,0,0],{'rootCause': 91,'requirements': 59,'stoppedEarly': 45,'annotated': 296,'parsed': 380,'taskNormalized': 61.27,'perTest': 66.24,'priceIn': 0.3,'priceOut': 0.45,'originalPanel': 23,'miniSwePanel': 20,'panelChange': -3}],
  ['Seed-1.8',[15.22,3.07,11.67,2.89,26.32,7.44,15,16.58,16.25,2.68],[8.33,8.33,13.89,4.81,16.67,20.41,15,8.66,25,8.66,37.5,12.5,6.25,10.83,0,0,13.46,3.33,11.11,11.11,12.5,13.82,0,0,7.14,7.14,43.75,10.83,68.75,20.73,0,0,0,0,16.67,16.67,12.5,21.65],{'stoppedEarly': 146,'rootCause': 56,'compilation': 42,'annotated': 320,'parsed': 381,'taskNormalized': 56.95,'perTest': 63.38}],
  ['GLM-4.7',[10.87,3.44,20.83,2.76,18.42,4.56,15,8.66,15.5,1.66],[10.42,6.91,2.78,4.81,16.67,0,15,16.58,15,8.66,25,17.68,0,0,0,0,17.31,3.33,38.89,5.56,8.33,8.33,0,0,21.43,7.14,25,17.68,25,0,0,0,0,0,25,14.43,0,0],{'toolFormat': 112,'rootCause': 70,'runtime': 34,'annotated': 324,'parsed': 382,'taskNormalized': 48.36,'perTest': 54.36,'priceIn': 0.41,'priceOut': 1.92,'originalPanel': 16.5,'miniSwePanel': 34,'panelChange': 17.5}],
  ['Qwen3-Coder-Plus',[6.52,3.44,16.67,6.24,9.21,5.74,10,10,10.25,3.56],[2.08,3.61,2.78,4.81,0,0,10,10,30,17.32,12.5,12.5,0,0,0,0,13.46,9.99,22.22,0,20.83,13.82,0,0,3.57,6.19,37.5,21.65,0,0,0,0,0,0,16.67,16.67,0,0],{'stoppedEarly': 85,'rootCause': 81,'compilation': 62,'annotated': 344,'parsed': 381,'taskNormalized': 46.83,'perTest': 58.75,'priceIn': 0.54,'priceOut': 2.16}],
  ['Kimi-K2',[5.98,0.94,17.5,1.44,9.21,5.74,5,8.66,10,1.22],[6.25,3.61,0,0,8.33,8.33,15,8.66,15,8.66,0,0,0,0,0,0,17.31,6.38,25,9.21,12.5,7.22,0,0,3.57,6.19,25,17.68,12.5,12.5,0,0,0,0,8.33,14.43,0,0],{'rootCause': 107,'stoppedEarly': 76,'requirements': 57,'annotated': 344,'parsed': 380,'taskNormalized': 49.8,'perTest': 59.01,'priceIn': 0.55,'priceOut': 2.19}],
  ['Minimax-M2',[6.52,4.07,9.17,4.33,11.84,4.36,10,10,8.5,2.29],[2.08,3.61,0,0,16.67,0,20,14.14,5,8.66,12.5,21.65,0,0,0,0,0,0,30.56,14.43,0,0,0,0,14.29,0,31.25,20.73,0,0,0,0,0,0,16.67,16.67,0,0],{'rootCause': 115,'requirements': 55,'stoppedEarly': 53,'annotated': 340,'parsed': 370,'taskNormalized': 49.49,'perTest': 62.21,'priceIn': 0.1,'priceOut': 0.1}],
];
// Table 11. At 100 turns, each pair gives the new percentage and the
// change from 50 turns, for the same 19 topics and then for all 100 tasks.
const extended: [string, number[]][] = [
  ['GPT-5.2',[43.75,6.25,25,5.56,54.17,4.17,70,10,20,0,62.5,31.25,50,18.75,50,25,92.31,21.15,100,5.56,62.5,12.5,25,12.5,100,14.29,93.75,0,87.5,37.5,66.67,0,100,0,66.67,8.33,87.5,-12.5,66.5,11]],
  ['Claude-Sonnet-4.5',[58.33,12.5,52.78,22.22,54.17,0,70,35,10,-10,81.25,50,31.25,31.25,0,0,76.92,30.77,86.11,13.89,50,25,12.5,12.5,100,25,93.75,12.5,93.75,18.75,0,0,50,50,100,0,50,-25,63.5,18]],
  ['Gemini-3-Pro',[18.75,-8.33,44.44,11.11,37.5,-4.17,60,10,35,-10,68.75,6.25,56.25,12.5,0,0,40.38,3.85,52.78,16.67,41.67,0,0,0,96.43,71.43,50,0,93.75,-6.25,25,-8.33,0,0,50,0,50,25,46.5,7.5]],
];

const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  priceIn: { name: 'API input price', unit: 'usd-per-mtok', note: 'Table 14 gives the price at evaluation time.' },
  priceOut: { name: 'API output price', unit: 'usd-per-mtok', note: 'Table 14 gives the price at evaluation time.' },
  turns50: { name: 'Pass rate at 50 turns', unit: '%', better: 'higher', note: 'Table 11 covers all 100 tasks.' },
  turns100: { name: 'Pass rate at 100 turns', unit: '%', better: 'higher', note: 'Table 11 also gives the individual topic scores at 100 turns.' },
  originalPanel: { name: 'Original scaffold on 50 tasks', unit: '%', better: 'higher', note: 'Table 6 averages four attempts per task.' },
  miniSwePanel: { name: 'mini-SWE-agent on 50 tasks', unit: '%', better: 'higher', note: 'Table 6 averages two attempts per task.' },
  panelChange: { name: 'Change with mini-SWE-agent in percentage points', unit: 'score', note: 'The 50-task comparison also changes the number of attempts.' },
  annotated: { name: 'Annotated failures', unit: 'count', note: 'The authors excluded 137 failed runs across all models from the annotations.' },
  parsed: { name: 'Parsed test summaries', unit: 'count', note: 'The authors tried to parse 400 summaries per model.' },
  taskNormalized: { name: 'Pass rate over tests, equal run weights', unit: '%', better: 'higher', note: 'Table 7 averages the test pass rates for runs with parsed summaries.' },
  perTest: { name: 'Pass rate over pooled tests', unit: '%', better: 'higher', note: 'Table 7 pools the outcomes of all parsed tests.' },
  earlierSystem: { name: 'System on the early website', unit: '%', better: 'higher', note: 'The earlier split has 48 System tasks.' },
  earlierAI: { name: 'AI on the early website', unit: '%', better: 'higher', note: 'The earlier split has 28 AI tasks.' },
};
for (const [key, name] of errors) stats[key] = {
  name: name + ' (annotated failures)', unit: 'count',
  note: 'Table 4 lists only the three most frequent labels for each model.',
};
for (const [i, key] of [...groups, 'overall'].entries()) {
  if (i < 4) parts[key] = { name: titles[i], unit: '%', group: 'Category', better: 'higher', note: current[i] + ' tasks in the published dataset.' };
  stats[key + 'Sd'] = { name: titles[i] + ' standard deviation', unit: '%', note: 'Table 2 reports four runs.' };
  if (i !== 2) stats['site' + key[0].toUpperCase() + key.slice(1)] = {
    name: titles[i] + ' on the revised website', unit: '%', better: 'higher',
    note: 'The website revised GPT-5.2 on May 25, 2026. Table 2 gives a different value.',
  };
  for (let k = 1; k <= 8; k++) stats['pass' + k + titles[i]] = {
    name: titles[i] + ' pass@' + k, unit: '%', better: 'higher',
    note: 'The separate pass@k chart uses the earlier split of 48 System tasks and 28 AI tasks.',
  };
}
for (const [key, name, n] of topics) {
  parts[key] = {
    name, group: 'Topic', unit: '%', better: 'higher',
    note: n < 5 ? 'The authors use this group of ' + n + (n === 1 ? ' task' : ' tasks') + ' for diagnosis only.' : n + ' tasks.',
  };
  stats[key + 'Sd'] = { name: name + ' standard deviation', unit: '%', note: 'Table 3 reports four runs at the 50-turn limit.' };
}
for (const [key, name] of [...topics, ['overall', 'Overall']] as [string, string, number?][]) {
  stats[key + 'Change'] = { name: name + ' change in percentage points', unit: 'score', note: 'Table 11 compares 100 turns with 50 turns.' };
}

// Validate the printed average against integral successes in four trials.
// Always display the published number.
function consistent(values: number[], sizes: number[], score: number): boolean {
  const hits = values.map((v, i) => Math.round(v * sizes[i] / 25));
  return sizes.length === values.length && hits.reduce((s, x) => s + x, 0) === 4 * score &&
    hits.every((v, i) => Math.abs(v * 25 / sizes[i] - values[i]) <= 0.005001);
}
function originalRuns() {
  const runs = new Map<string, Run>();
  for (const [name, category, topic, other] of paper) {
    const r: Run = { model: guardSnapshot(name), score: category[8], trials: 4, metrics: { ...other, overallSd: category[9] } };
    const measures = (key: string, i: number, v: number[]) => {
      r.metrics[key] = v[i * 2];
      r.metrics[key + 'Sd'] = v[i * 2 + 1];
    };
    groups.forEach((key, i) => measures(key, i, category));
    topics.forEach(([key], i) => measures(key, i, topic));
    if (!consistent(groups.map(k => r.metrics[k]), current, r.score) ||
        !consistent(topics.map(([k]) => r.metrics[k]), topics.map(t => t[2]), r.score)) throw new Error('CSBench paper split mismatch');
    runs.set(name, r);
  }
  return runs;
}
function addBudget(runs: Map<string, Run>, output: Run[]) {
  for (const [name, v] of extended) {
    const r = runs.get(name)!;
    const x: Run = { model: r.model, score: v[38], setting: '100 turns', trials: 4, metrics: { overallChange: v[39] } };
    topics.forEach(([key], i) => {
      x.metrics[key] = v[2 * i];
      x.metrics[key + 'Change'] = v[2 * i + 1];
      if (Math.abs(v[2 * i] - r.metrics[key] - v[2 * i + 1]) > 0.011) throw new Error('Invalid CSBench budget change');
    });
    if (x.score - r.score !== v[39] || !consistent(topics.map(([k]) => x.metrics[k]), topics.map(t => t[2]), x.score)) {
      throw new Error('Invalid CSBench extended score');
    }
    Object.assign(r.metrics, { turns50: r.score, turns100: x.score });
    output.push(x);
  }
}
function addSite(html: string, runs: Map<string, Run>, output: Run[]) {
  const t = tables(html).find(tab => tab[0]?.map(c => c.text).join('|') === 'Model|System (48)|AI (28)|Application (19)|Others (5)|Overall (100)');
  if (!t || !text(html).includes('50 interaction rounds. Results are averaged over 4 independent runs (avg@4)')) {
    throw new Error('CSBench website protocol changed');
  }
  const seen = new Set<string>();
  for (const [first, ...cells] of t.slice(1)) {
    const label = first?.html.match(/<strong>([^<]+)<\/strong>\s+<span class="model-org">[^<]+<\/span>/)?.[1]?.trim();
    const name = label === 'Sonnet-4.5' ? 'Claude-Sonnet-4.5' : label;
    if (!name || seen.has(name) || cells.length !== 5) throw new Error('Invalid CSBench model');
    seen.add(name);
    const values = cells.map(({ text }) => {
      if (!/^\d+\.\d{2}%$/.test(text) || parseFloat(text) > 100) throw new Error('Invalid CSBench percentage');
      return parseFloat(text);
    });
    const score = values.pop()!;
    const r = runs.get(name);
    const prior = Boolean(r && name !== 'GPT-5.2') || name === 'Qwen3-Coder';
    if (!consistent(values, prior ? earlier : current, score)) throw new Error('Review CSBench category counts for ' + name);
    if (name === 'Qwen3-Coder') {
      // The website omits the Plus designation. Do not resolve it to a checkpoint.
      if (score !== 10.25 || values.join() !== '6.25,17.86,9.21,10') throw new Error('Review CSBench Qwen variant');
    } else if (!r) {
      output.push({ model: guardSnapshot(name), score, trials: 4, metrics: Object.fromEntries(groups.map((k, i) => [k, values[i]])) });
    } else if (name === 'GPT-5.2') {
      if (score !== 56 || values.join() !== '34.24,70.83,77.63,85') throw new Error('Review CSBench GPT-5.2 revision');
      Object.assign(r.metrics, { siteSystem: values[0], siteAi: values[1], siteOthers: values[3], siteOverall: score });
    } else {
      if (score !== r.score || values[2] !== r.metrics.application || values[3] !== r.metrics.others) {
        throw new Error('Review CSBench website change for ' + name);
      }
      Object.assign(r.metrics, { earlierSystem: values[0], earlierAI: values[1] });
    }
  }
  if (![...paper.map(([n]) => n === 'Qwen3-Coder-Plus' ? 'Qwen3-Coder' : n), 'GPT-5.4', 'GPT-5.3-Codex'].every(n => seen.has(n))) {
    throw new Error('CSBench reference model missing');
  }
}
type Chart = { title: string; xAxis: number[]; series: { name: string; data: number[] }[] };
function addPassCurves(html: string, runs: Map<string, Run>) {
  const payload = html.match(/const chartsData = (\[.+\]);/)?.[1];
  if (!payload) throw new Error('Missing CSBench pass@k data');
  const charts: Chart[] = JSON.parse(payload);
  const names = ['GPT-5.2', 'Claude-Sonnet-4.5', 'Gemini-3-Pro', 'Seed-1.8'];
  if (charts.length !== 5 || !charts.every((c, i) => c.title === titles[i] && c.xAxis.join() === '1,2,3,4,5,6,7,8' &&
    c.series.map(s => s.name).join() === names.join() && c.series.every(s => s.data.length === 8 &&
      s.data.every((n, j, a) => Number.isFinite(n) && n >= 0 && n <= 1 && (!j || n >= a[j - 1]))))) {
    throw new Error('CSBench pass@k series changed');
  }
  names.forEach((name, i) => {
    const r = runs.get(name)!;
    for (let k = 1; k <= 8; k++) {
      const values = charts.map(c => c.series[i].data[k - 1]);
      const sum = earlier.reduce((s, n, a) => s + n * values[a], 0);
      if (Math.abs(sum - 100 * values[4]) > 1e-6) throw new Error('Inconsistent CSBench pass@k');
      values.forEach((v, j) => { r.metrics['pass' + k + titles[j]] = Number((100 * v).toPrecision(5)); });
    }
  });
}

export default {
  benchmark: 'csbench-system-construction',
  url: FEED + '#leaderboard',
  feed: FEED,
  terms: 'The authors publish the leaderboard and pass@k curves on the project site. Tables 2–4, 6, 7, 11, 12 and 14 of arXiv:2611.39717 supply the paper results under CC BY 4.0.',
  headline: 'Each score averages four attempts on 100 tasks. The default limit is 50 turns. Table 11 also reports 100 turns. The website adds GPT-5.4 and GPT-5.3-Codex. It gives GPT-5.2 56%, compared with 55.5% in Table 2. The revised entries fit the paper’s 46 System and 30 AI tasks. Earlier website entries use 48 and 28.',
  parts, stats,
  async fetch(): Promise<LeaderboardRow[]> {
    const runs = originalRuns();
    const output = [...runs.values()];
    addBudget(runs, output);
    addSite(await fetchText(FEED), runs, output);
    addPassCurves(await fetchText(FEED + 'pass_k_performance.html'), runs);
    return output;
  },
} satisfies Leaderboard;
