import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { tables } from '../lib/html.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';

// The project site and current README list v2. This paper reports the
// original challenge evaluation, including all four GPT-5 configurations.
const feed = 'https://arxiv.org/html/2509.26574';
const scoreKeys = ['checkpoint', 'checkpointExpert', 'consistent', 'consistentCheckpoint', 'consistentExpert'];
const priceKeys = ['inputTokens', 'inputPrice', 'cachedTokens', 'cachedPrice', 'reasoningTokens', 'reasoningPrice', 'responseTokens', 'responsePrice', 'totalTokens'];
const exampleKeys = ['example', 'example1', 'example2', 'example2Expert', 'example3', 'example3Expert'];
const percent = (name: string): BoardStat => ({ name, unit: '%', better: 'higher' });
const stats: Record<string, BoardStat> = {
  checkpoint: percent('Checkpoint accuracy without expert answers'),
  checkpointExpert: percent('Checkpoint accuracy with expert answers'),
  consistent: percent('Challenges solved in at least four of five runs'),
  consistentCheckpoint: percent('Checkpoints consistently solved without expert answers'),
  consistentExpert: percent('Checkpoints consistently solved with expert answers'),
  totalTokens: { name: 'Total tokens per challenge', unit: 'tokens' },
};
for (const name of ['input', 'cached', 'reasoning', 'response']) {
  const label = name === 'cached' ? 'Cached input' : name[0].toUpperCase() + name.slice(1);
  stats[name + 'Tokens'] = { name: label + ' tokens per challenge', unit: 'tokens' };
  stats[name + 'Price'] = { name: label + ' price per million tokens', unit: 'usd-per-mtok', better: 'lower' };
}
const examples = ['Challenge', 'Checkpoint 1', 'Checkpoint 2', 'Checkpoint 2 with expert answer', 'Checkpoint 3', 'Checkpoint 3 with expert answer'];
exampleKeys.forEach((k, i) => {
  stats[k] = { name: 'Public example, ' + examples[i], unit: 'count', better: 'higher',
    note: 'Table 4. Correct answers out of five on the published example, excluded from the 70 test challenges.' };
});
const models: Record<string, string> = {
  'gpt5-2025-08-07': 'GPT-5', 'o3-2025-04-16': 'o3', 'o4-mini-2025-04-16': 'o4-mini',
  'claude-opus-4-20250514': 'Claude Opus 4', 'Llama-4-Maverick-17B-128E-Instruct-FP8': 'Llama 4 Maverick',
  'gemini-2.5-pro': 'Gemini 2.5 Pro (snapshot unspecified)',
  'gemini-2.5-flash': 'Gemini 2.5 Flash (snapshot unspecified)',
  'deepseek-reasoner': 'DeepSeek R1 (snapshot unspecified)',
  'chatgpt-4o-latest': 'GPT-4o (snapshot unspecified)',
};
const key = (name: string) => name.replace(/^Gemini-2\.5 /, 'Gemini 2.5 ');
function numeric(s: string) {
  if (!/^\d+(?:\.\d+)?$/.test(s) || !Number.isFinite(Number(s))) throw Error('Bad CritPt number');
  return Number(s);
}

export function parseCritPt(source: string): LeaderboardRow[] {
  const html = source.replaceAll('<span style="visibility:hidden">0</span>', '');
  const read = (id: string, headers: string[], width: number) => {
    const sections = html.split('id="' + id + '"');
    if (sections.length !== 2) throw Error('Missing or duplicate CritPt table ' + id);
    const blocks = tables(sections[1].split('</figure>')[0]);
    if (blocks.length !== 1) throw Error('Changed CritPt layout');
    const rows = blocks[0].map(r => r.map(x => x.text));
    if (headers.some((v, i) => rows[i]?.join('|') !== v)) throw Error('Changed CritPt headers ' + id);
    const body = rows.slice(headers.length);
    const map = new Map(body.map(r => [key(r[0]), r.slice(1)]));
    if (body.length !== 12 || map.size !== body.length || body.some(r => r.length !== width))
      throw Error('Incomplete CritPt results ' + id);
    return map;
  };
  const configs = read('S4.T2', ['Model Name|Reasoning Effort|Tool Use|Company'], 4);
  const scores = read('S4.T3', [
    'Model Name|Average Accuracy (%)|Consistently Solved Rate (%)',
    '|Challenge|Checkpoint|Challenge|Checkpoint',
    '||w/o expert answer|w/ expert answer||w/o expert answer|w/ expert answer',
  ], 7);
  const demo = read('S4.T4', [
    'Model Name|Challenge|Checkpoint 1|Checkpoint 2|Checkpoint 3',
    '|||w/o expert answer|w/ expert answer|w/o expert answer|w/ expert answer',
  ], 7);
  const apis = read('A1.T5', ['Model Name|API Name|Reasoning Effort|Tool Use'], 4);
  const costs = read('A1.T6', [
    'Model Name|Input|Cached Input|Reasoning|Response|Total',
    '|Tokens|Price ($/1M)|Tokens|Price ($/1M)|Tokens|Price ($/1M)|Tokens|Price ($/1M)|Tokens|Cost/run ($)',
  ], 11);
  const seen = new Set<string>();
  return [...scores].map(([name, values]) => {
    const api = apis.get(name), config = configs.get(name), price = costs.get(name), example = demo.get(name);
    if (!api || !config || !price || !example || api[1] !== config[0] || api[2] !== config[1])
      throw Error('Missing or conflicting CritPt configuration ' + name);
    const model = models[api[0].replaceAll(' ', '')];
    if (typeof model !== 'string' || key(name).replace(/ \(.+$/, '').replaceAll('-', ' ') !== model.split(' (')[0].replaceAll('-', ' '))
      throw Error('Unknown CritPt API ' + name);
    const settings = ['Original'];
    if (api[1] !== '/') settings.push(api[1].replace(' *', '').replace(/^reasoning_tokens=(\d+)$/, '$1 reasoning tokens'));
    if (api[2] !== '/') settings.push(api[2]);
    if (model === 'Llama 4 Maverick') settings.push('FP8');
    const setting = settings.join(', ');
    if (seen.has(model + setting)) throw Error('Duplicate CritPt setting');
    seen.add(model + setting);
    const rates = values.map(numeric), amounts = price.map(numeric);
    if (rates.some(v => v > 100) || amounts[2] > amounts[0] || amounts[9] <= 0 ||
        [0, 2, 4, 6, 8].some(i => !Number.isInteger(amounts[i]))) throw Error('Invalid CritPt figures');
    const metrics: Record<string, number> = {};
    scoreKeys.forEach((k, i) => { metrics[k] = rates[i + 1]; });
    priceKeys.forEach((k, i) => { metrics[k] = amounts[i]; });
    exampleKeys.forEach((k, i) => {
      if (!/^[0-5]\/5$/.test(example[i])) throw Error('Bad example denominator');
      metrics[k] = Number(example[i][0]);
    });
    return { model, setting, score: rates[0], trials: 5, cost: amounts[9],
      tokens: metrics.reasoningTokens + metrics.responseTokens, metrics };
  });
}
const board: Leaderboard = {
  benchmark: 'critpt', url: feed + '#S4.T3', feed, static: 'paper', terms: PAPER_TERMS,
  headline: 'Table 3 reports average accuracy over five runs on each of the 70 original test challenges. The public example and checkpoints do not enter this average.',
  stats,
  chart: {
    title: 'Challenge accuracy and cost',
    x: { key: 'cost', label: 'Cost per challenge attempt', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Challenge accuracy', unit: '%', better: 'higher' },
    note: 'Table 6 reports the costs shown. For GPT-5 with tools, the printed token counts and prices do not reproduce those totals.',
  },
  async fetch() { return parseCritPt(await paperHtml(feed)); },
};
export default board;
