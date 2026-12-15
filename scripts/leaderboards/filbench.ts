// Read the public Space, which publishes two linked score tables and
// output prices. The Space's app.py sets "Incomplete" to ~isna().any().
// True means every task is present. Require all 21 task values as well.
// src/schema.py lists the sample weights for each of the four categories.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://filbench-filbench-leaderboard.hf.space/config';
const paper = 'https://arxiv.org/abs/2508.03523';
const categories = ['culturalKnowledge', 'classicalNlp', 'readingComp', 'generation'];
const categoryHeaders = ['🌏 Cultural Knowledge', '🏛️ Classical NLP', '📖 Reading Comprehension', '🔢 Generation'];
const baseHeaders = ['Model', 'Average ⬆️', 'Precision', '# Parameters', 'Multilingual', 'Model Type', 'Submission', 'Submission Date'];
const tasks: [string, string, number, number][] = [
  ['balita', '🏛️ BalitaNLP', 1, 35177],
  ['belebeleCeb', '📖 Belebele (ceb)', 2, 900],
  ['belebeleFil', '📖 Belebele (fil)', 2, 900],
  ['cebuaNer', '🏛️ CebuaNER', 1, 1310],
  ['dengue', '🏛️ Dengue', 1, 4015],
  ['firecs', '🏛️ FiReCS', 1, 7340],
  ['globalMmlu', '🌏 Global-MMLU', 0, 14042],
  ['include', '🌏 INCLUDE', 0, 500],
  ['kalahi', '🌏 KALAHI', 0, 150],
  ['newsPh', '📖 NewsPH NLI', 2, 90000],
  ['ntrex128', '🔢 NTREX-128', 3, 1997],
  ['readabilityCeb', '📖 Readability (ceb)', 2, 350],
  ['sib200Ceb', '🏛️ SIB-200 (ceb)', 1, 99],
  ['sib200Tgl', '🏛️ SIB-200 (tgl)', 1, 99],
  ['stingray', '🌏StingrayBench', 0, 100],
  ['tatoebaCeb', '🔢 Tatoeba (ceb)', 3, 377],
  ['tatoebaTgl', '🔢 Tatoeba (tgl)', 3, 2499],
  ['tico19', '🔢 TICO-19', 3, 971],
  ['tlUnified', '🏛️ TLUnified NER', 1, 1579],
  ['universalNerCeb', '🏛️ Universal NER (ceb)', 1, 49],
  ['universalNerTgl', '🏛️ Universal NER (tgl)', 1, 56],
];
const labels = categoryHeaders.map(h => h.slice(h.indexOf(' ') + 1));
const stats: Record<string, BoardStat> = {
  stderr: { name: 'Standard error', unit: '%' },
  priceOut: { name: 'Output price', unit: 'usd-per-mtok', better: 'lower' },
};
for (let i = 0; i < categories.length; i++) {
  stats[categories[i] + 'Stderr'] = { name: labels[i] + ' standard error', unit: '%' };
}

// Tables 6 and 8 give model licenses, standard errors and earlier scores.
// The paper and live category values differ for three models. Preserve those
// old results as paper rows. Never apply their uncertainty to a new score.
type Paper = [string, string, number[], number[], string];
const original: Paper[] = [
  ['mistralai/Mixtral-8x7B-Instruct-v0.1', 'mixtral-8x7b', [50.26, 49.88, 84.19, 60.95, 6.02], [1.09, 3.67, 0.29, 0.19, 0.31], 'Apache 2.0'],
  ['mistralai/Mixtral-8x22B-Instruct-v0.1', 'mixtral-8x22b', [54.28, 54.47, 87.19, 64.78, 10.7], [1.09, 3.62, 0.25, 0.19, 0.31], 'Apache 2.0'],
  ['google/gemma-2-27b-it', 'gemma-2-27b', [55.22, 68.76, 87.99, 48.77, 15.38], [1.04, 3.32, 0.25, 0.19, 0.38], 'Gemma License'],
  ['google/gemma-2-9b-it', 'gemma-2-9b', [53.33, 63.69, 87.47, 50.65, 11.51], [1.08, 3.47, 0.25, 0.2, 0.4], 'Gemma License'],
  ['gpt-4o-mini', 'gpt-4o-mini', [42.32, 25.09, 73.12, 47.78, 23.29], [1.81, 3.26, 3.18, 0.34, 0.59], 'OpenAI ToS'],
  ['meta-llama/Llama-3.1-70B-Instruct', 'llama-3-1-70b', [59.66, 72.16, 90.27, 52.17, 24.03], [1.17, 3.21, 0.83, 0.28, 0.37], 'Llama 3.1 License'],
  ['meta-llama/Llama-3.1-8B-Instruct', 'llama-3-1-8b', [47.38, 52.08, 86.61, 46.42, 4.42], [1.51, 3.68, 1.9, 0.24, 0.2], 'Llama 3.1 License'],
  ['gpt-4o-2024-08-06', 'gpt-4o-aug-2024', [72.73, 73.29, 89.03, 80.12, 46.48], [1.66, 3.01, 2.05, 0.9, 0.6], 'OpenAI ToS'],
  ['Qwen/Qwen2.5-32B-Instruct', 'qwen2-5-32b', [57.88, 66.83, 89.32, 70.59, 4.79], [1.45, 3.45, 1.99, 0.18, 0.17], 'Apache 2.0'],
  ['Qwen/Qwen2.5-14B-Instruct', 'qwen2-5-14b', [52.41, 59.27, 86.27, 59.95, 4.14], [1.63, 3.61, 2.56, 0.2, 0.14], 'Apache 2.0'],
  ['Qwen/Qwen2.5-72B-Instruct', 'qwen2-5-72b', [63.08, 73.11, 88.6, 75.62, 14.98], [0.99, 3.22, 0.24, 0.17, 0.33], 'Qwen License'],
  ['Qwen/Qwen2.5-7B-Instruct', 'qwen2-5-7b', [50.46, 51.61, 85.58, 60.47, 4.19], [1.08, 3.68, 0.27, 0.2, 0.15], 'Apache 2.0'],
  ['mistralai/Ministral-8B-Instruct-2410', 'ministral-8b', [47.33, 42.02, 77.95, 62.33, 7], [1.66, 3.62, 2.59, 0.2, 0.25], 'Mistral AI License'],
  ['CohereForAI/aya-expanse-32b', 'aya-expanse-32b', [47.84, 53.22, 87.47, 46.09, 4.58], [1.41, 3.65, 1.6, 0.21, 0.16], 'CC BY NC 4.0'],
  ['google/gemma-3-27b-it', 'gemma-3-27b', [55.17, 71.41, 88.61, 53.23, 7.42], [0.99, 3.24, 0.24, 0.19, 0.3], 'Gemma License'],
  ['meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8', 'llama-4-maverick', [67.67, 76.75, 87.28, 72.99, 33.67], [1.04, 3.04, 0.26, 0.18, 0.71], 'Llama 4 License'],
  ['meta-llama/Llama-4-Scout-17B-16E-Instruct', 'llama-4-scout', [63.2, 74.31, 87.88, 70.86, 19.75], [1.05, 3.14, 0.25, 0.18, 0.63], 'Llama 4 License'],
  ['aisingapore/Llama-SEA-LION-v3-70B-IT', 'aisingapore/Llama-SEA-LION-v3-70B-IT', [61.07, 76.78, 89.99, 53.56, 23.95], [0.95, 3.02, 0.23, 0.19, 0.34], 'Llama 3.1 License'],
  ['Tower-Babel/Babel-83B-Chat', 'Tower-Babel/Babel-83B-Chat', [60.85, 75.21, 88.81, 64.85, 14.53], [0.96, 3.11, 0.25, 0.19, 0.29], 'SeaLLM License'],
  ['sail/Sailor2-20B-Chat', 'sail/Sailor2-20B-Chat', [58.61, 66.43, 89.03, 63.03, 15.95], [1.06, 3.41, 0.25, 0.19, 0.38], 'Apache 2.0'],
  ['aisingapore/gemma2-9b-cpt-sea-lionv3-instruct', 'aisingapore/Gemma-SEA-LION-v3-9B-IT', [56.14, 64.44, 88.55, 54.46, 17.1], [1.53, 3.43, 0.25, 0.2, 2.25], 'Gemma License'],
  ['Tower-Babel/Babel-9B-Chat', 'Tower-Babel/Babel-9B-Chat', [52.75, 60.06, 87.67, 56.49, 6.79], [1.48, 3.57, 1.9, 0.2, 0.26], 'SeaLLM License'],
  ['sail/Sailor2-8B-Chat', 'sail/Sailor2-8B-Chat', [52.49, 58.94, 86.03, 50.69, 14.29], [1.1, 3.57, 0.27, 0.23, 0.36], 'Apache 2.0'],
  ['aisingapore/llama3.1-8b-cpt-sea-lionv3-instruct', 'aisingapore/Llama-SEA-LION-v3-8B-IT', [50.32, 59.89, 83.33, 47.47, 10.6], [1.08, 3.56, 0.28, 0.1, 0.29], 'Llama 3.1 License'],
  ['SeaLLMs/SeaLLMs-v3-7B-Chat', 'SeaLLMs/SeaLLMs-v3-7B-Chat', [49.06, 52.04, 79.68, 62.47, 2.08], [1.06, 3.66, 0.33, 0.19, 0.1], 'SeaLLM License'],
  ['neulab/Pangea-7B', 'neulab/Pangea-7B', [43.98, 46.23, 78.8, 47.74, 3.15], [1.08, 3.7, 0.29, 0.22, 0.15], 'Apache 2.0'],
  ['SeaLLMs/SeaLLMs-v3-1.5B-Chat', 'SeaLLMs/SeaLLMs-v3-1.5B-Chat', [43.2, 37.14, 75.17, 56.85, 2.08], [1.07, 3.61, 0.33, 0.2, 0.14], 'SeaLLM License'],
];
const paperByName = new Map(original.map(row => [row[0], row]));
type Frame = { headers: string[]; data: unknown[][] };
type Trace = { hovertext: string[]; x: FloatVector; y: FloatVector };
type FloatVector = { dtype: string; bdata: string };
type Component = { type: string; props: { value?: Frame | { type: string; plot: string } } };
function vector(v: FloatVector, size: number) {
  const b = Buffer.from(v.bdata, 'base64');
  if (v.dtype !== 'f8' || b.length !== size * 8) throw new Error('FilBench: unknown Plotly data type');
  return Array.from({ length: size }, (_, i) => b.readDoubleLE(i * 8));
}
function getPrices(components: Component[]) {
  const prices = new Map<string, { price: number; score: number }>();
  for (const c of components) {
    const value = c.props.value;
    if (c.type !== 'plot' || !value || !('plot' in value) || value.type !== 'plotly') continue;
    const plot = JSON.parse(value.plot);
    if (plot.layout.xaxis.title.text !== 'Price-per-token ($/1M output tokens), log scale') continue;
    for (const item of plot.data as Trace[]) {
      const x = vector(item.x, item.hovertext.length), y = vector(item.y, item.hovertext.length);
      item.hovertext.forEach((name, i) => {
        if (prices.has(name) || !(x[i] > 0) || !Number.isFinite(x[i]) || !Number.isFinite(y[i])) {
          throw new Error('FilBench: invalid price point');
        }
        prices.set(name, { price: x[i], score: y[i] });
      });
    }
  }
  if (prices.size < 16) throw new Error('FilBench: incomplete price data');
  return prices;
}
function table(components: Component[], headers: string[]) {
  const expected = [...baseHeaders, ...headers, 'Incomplete'];
  const found: Frame[] = [];
  for (const c of components) {
    const value = c.props.value;
    if (c.type === 'leaderboard' && value && 'headers' in value && value.headers.join('|') === expected.join('|')) found.push(value);
  }
  if (found.length !== 1) throw new Error('FilBench: changed data table');
  const rows = new Map<string, unknown[]>();
  for (const row of found[0].data) {
    const name = typeof row[0] === 'string' && row[0].match(/<a\b[^>]*>([^<>]+)<\/a>/i)?.[1];
    if (!name || row.length !== expected.length || typeof row.at(-1) !== 'boolean' || rows.has(name)) {
      throw new Error('FilBench: duplicate or incomplete entry');
    }
    rows.set(name, row);
  }
  return rows;
}
function rate(x: unknown) {
  if (typeof x !== 'number' || !Number.isFinite(x) || x < 0 || x > 100) throw new Error('FilBench: invalid score');
  return x;
}
function addPaper(row: LeaderboardRow, original: Paper) {
  const [, , scores, errors, license] = original;
  row.license = license;
  row.open = !license.includes('ToS');
  row.score = scores[0];
  row.metrics!.stderr = errors[0];
  categories.forEach((key, i) => {
    row.metrics![key] = scores[i + 1];
    row.metrics![key + 'Stderr'] = errors[i + 1];
  });
}
const board: Leaderboard = {
  benchmark: 'filbench', url: 'https://huggingface.co/spaces/filbench/filbench-leaderboard', feed, stats,
  terms: 'The FilBench authors publish results on their public Space. Tables 6 and 8 of arXiv:2508.03523 supply model details and uncertainty estimates.',
  headline: 'Mean of four categories. Each category weights tasks by sample count. The leaderboard and paper differ on generation for three models, shown separately.',
  chart: {
    title: 'Cost-Efficiency Plot',
    x: { key: 'priceOut', label: 'Price per million output tokens', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'FilBench score', unit: '%', better: 'higher' },
    note: 'The authors publish these output prices for 16 models.',
  },
  parts: {
    ...Object.fromEntries(categories.map((key, i) => [key, { name: labels[i], group: 'Category' }])),
    ...Object.fromEntries(tasks.map(([key, label, i]) => [key, { name: label.replace(/^[^A-Za-z]+/, ''), group: labels[i] }])),
  },
  aliases: {
    'gpt-4o-mini (snapshot unspecified)': 'gpt-4o-mini',
    'mistralai/Mixtral-8x7B-Instruct-v0.1': 'mixtral-8x7b',
    'mistralai/Mixtral-8x22B-Instruct-v0.1': 'mixtral-8x22b',
    'google/gemma-2-27b-it': 'gemma-2-27b',
    'google/gemma-2-9b-it': 'gemma-2-9b',
    'meta-llama/Llama-3.1-70B-Instruct': 'llama-3-1-70b',
    'meta-llama/Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'Qwen/Qwen2.5-32B-Instruct': 'qwen2-5-32b',
    'Qwen/Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Qwen/Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Qwen/Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'mistralai/Ministral-8B-Instruct-2410': 'ministral-8b',
    'CohereForAI/aya-expanse-32b': 'aya-expanse-32b',
    'google/gemma-3-27b-it': 'gemma-3-27b',
    'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8': 'llama-4-maverick',
    'meta-llama/Llama-4-Scout-17B-16E-Instruct': 'llama-4-scout',
    'Qwen/Qwen3-32B': 'qwen3-32b',
    'Qwen/Qwen3-14B': 'qwen3-14b',
    'Qwen/Qwen3-8B': 'qwen3-8b',
    'Qwen/Qwen3-4B': 'qwen3-4b',
    'CohereLabs/c4ai-command-r7b-12-2024': 'command-r7b-12-2024',
    'CohereLabs/c4ai-command-a-03-2025': 'cohere-command-a',
    'google/gemma-3-12b-it': 'gemma-3-12b',
  },
  async fetch() {
    const { components }: { components: Component[] } = JSON.parse(await fetchText(feed));
    const summary = table(components, categoryHeaders);
    const detail = table(components, tasks.map(t => t[1]));
    const prices = getPrices(components);
    const rows: LeaderboardRow[] = [];
    let complete = 0, paperCount = 0;
    for (const [name, a] of summary) {
      const b = detail.get(name);
      if (!b || a[1] !== b[1] || a.at(-1) !== b.at(-1)) throw new Error('FilBench: unmatched tables');
      if (b.at(-1) !== true) continue;
      complete++;
      const score = rate(a[1]);
      const values = categories.map((_, i) => rate(a[i + 8]));
      const metrics: Record<string, number> = {};
      const sums = [0, 0, 0, 0], weights = [0, 0, 0, 0];
      tasks.forEach(([key, , group, weight], i) => {
        const n = rate(b[i + 8]);
        metrics[key] = n;
        sums[group] += n * weight;
        weights[group] += weight;
      });
      categories.forEach((key, i) => {
        if (Math.abs(sums[i] / weights[i] - values[i]) > 0.01001) throw new Error('FilBench: category mismatch ' + name);
        metrics[key] = values[i];
      });
      if (Math.abs(values.reduce((a, b) => a + b, 0) / 4 - score) > 0.01001) throw new Error('FilBench: mean mismatch');
      const pair = prices.get(name);
      if (pair) {
        if (Math.abs(pair.score - score) > 0.0051) throw new Error('FilBench: mismatched price');
        metrics.priceOut = pair.price;
        prices.delete(name);
      }
      const prior = paperByName.get(name);
      const model = prior && prior[1].includes('/') ? prior[1] : name;
      const row: LeaderboardRow = { model, score, metrics };
      if (typeof a[3] === 'number' && Number.isFinite(a[3]) && a[3] > 0) row.params = a[3];
      if (a[6] === true && typeof a[7] === 'string' && /^\d{4}-\d\d-\d\d/.test(a[7])) row.date = a[7].slice(0, 10);
      if (prior) {
        paperCount++;
        if (prior[2].every((v, i) => v === [score, ...values][i])) addPaper(row, prior);
        else {
          const old: LeaderboardRow = { model, params: row.params, score: 0, metrics: {}, link: paper, setting: 'Original paper' };
          addPaper(old, prior);
          rows.push(old);
          row.setting = 'Leaderboard';
          row.license = old.license;
          row.open = old.open;
        }
      }
      rows.push(row);
    }
    if (summary.size !== detail.size || complete < 37 || prices.size || paperCount !== original.length) {
      throw new Error('FilBench: incomplete release');
    }
    return checked(rows, 37);
  },
};
export default board;
