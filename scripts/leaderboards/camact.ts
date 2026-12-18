import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const site = 'https://hhankyangg.github.io/camact-page/';
const page = site + 'leaderboard/index.html';
const agent = 'DeepSeek-V4.1-Flash';
const split = new Map([['Single-turn', 134], ['History-dependent', 133], ['Multi-turn', 133]]);
const families = new Map([
  ['Self-RAG', 'Retrieval-augmented generation'], ['HippoRAG2', 'Retrieval-augmented generation'],
  ['LightMem', 'Memory layer'], ['Mem0', 'Memory layer'],
  ...['Claude Code', 'Codex', 'Deepseek Hermes', 'OpenClaw', 'CamRoll', 'CamAct-CLAR']
    .map(name => [name, 'Agent harness'] as const),
]);

type Dict = Record<string, unknown>;

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('CamAct: review ' + field);
}

function object(x: unknown, field: string): Dict {
  check(x && typeof x === 'object' && !Array.isArray(x), field);
  return x as Dict;
}

function fields(r: Dict, keys: string[], extra: string[] = []) {
  check(keys.every(k => Object.hasOwn(r, k)) && Object.keys(r).every(k => keys.includes(k) || extra.includes(k)), 'columns');
}

// The two data files each assign one object. Quote bare keys outside strings, then
// let JSON reject expressions. Neither file is executed or imported as a module.
function assignment(raw: string, key: string): Dict {
  const m = /^(?:\s*\/\/[^\n]*\n)*\s*window\.(\w+)\s*=\s*(\{[\s\S]*\})\s*;\s*$/.exec(raw);
  check(m && m[1] === key, 'data wrapper');
  let keys = 0, seen = 0;
  const text = m[2].replace(/"(?:[^"\\]|\\.)*"|([A-Za-z_]\w*)(?=\s*:)|:/g, (token, name) => {
    if (token === ':') keys++;
    return name ? JSON.stringify(name) : token;
  });
  const data: unknown = JSON.parse(text, (_, v, context?: { source?: string }) => {
    if (v && typeof v === 'object' && !Array.isArray(v)) seen += Object.keys(v).length;
    if (typeof v === 'number') {
      check(String(v) === context?.source?.replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1'), 'numeric precision');
    }
    return v;
  });
  check(keys === seen, 'duplicate key');
  return object(data, key);
}

function scope(raw: string) {
  const b = assignment(raw, 'CamActBenchmark');
  fields(b, ['users', 'albums', 'images', 'tasks', 'checks', 'settings', 'categories']);
  check(b.users === 20 && b.albums === 20 && b.images === 15606 && b.tasks === 400 && b.checks === 2424, 'task set');
  const counts = new Map([
    ['Direct photo sharing', 49], ['Contextual reply', 39], ['Photo publishing', 43], ['Cross-event storytelling', 42],
    ['Album organization', 45], ['Experience archiving', 52], ['Preparation', 47], ['Scheduling', 44], ['Service planning', 39],
  ]);
  for (const [list, field, expected] of [[b.settings, 'label', split], [b.categories, 'name', counts]] as const) {
    check(Array.isArray(list) && list.length === expected.size, field + ' count');
    const seen = new Set<string>();
    for (const item of list) {
      const r = object(item, field);
      const name = r[field];
      check(typeof name === 'string' && expected.has(name) && !seen.has(name) && r.count === expected.get(name), field);
      seen.add(name);
    }
  }
}

function percent(value: unknown, method: string, name: string): number {
  const n = name === 'Overall' ? 400 : split.get(name)!;
  check(typeof value === 'number' && value >= 0 && value <= 100, method + ' ' + name);
  const passes = Math.round(value * n / 100);
  // Both the board and Table 2 print this LightMem pair. Keep the two published
  // percentages, even though normal two-decimal rounding gives 46.62 and 36.09.
  const published = method === 'LightMem' &&
    ((name === 'History-dependent' && value === 46.61) || (name === 'Multi-turn' && value === 36.10));
  check(published || Number((passes * 100 / n).toFixed(2)) === value, method + ' rate scale');
  return value;
}

export function camActRows(benchmark: string, results: string): LeaderboardRow[] {
  scope(benchmark);
  const r = assignment(results, 'CamActResults');
  fields(r, ['model', 'methods']);
  check(r.model === agent || r.model === 'DeepSeek V4.1 Flash', 'agent model');
  // Any new method needs an attribution review. The board publishes one agent
  // model and compares complete retrieval, memory and agent systems around it.
  check(Array.isArray(r.methods) && r.methods.length === families.size, 'method count');
  const seen = new Set<string>();
  return r.methods.map(item => {
    const row = object(item, 'method');
    fields(row, ['name', 'family', 'pass', 'stepReward', 'tokensM', 'requests'], ['logo', 'logoTitle', 'ours']);
    const name = row.name === 'CAMACT-CLAR' ? 'CamAct-CLAR' : row.name;
    check(typeof name === 'string' && !seen.has(name) && families.has(name) &&
      typeof row.family === 'string' && row.family === families.get(name), 'method identity');
    seen.add(name);
    const p = object(row.pass, 'pass rates');
    fields(p, ['Overall', ...split.keys()]);
    const score = percent(p.Overall, name, 'Overall');
    const singleTurn = percent(p['Single-turn'], name, 'Single-turn');
    const historyDependent = percent(p['History-dependent'], name, 'History-dependent');
    const multiTurn = percent(p['Multi-turn'], name, 'Multi-turn');
    // Check the counts only. A missing overall value cannot be reconstructed from the splits.
    check(Math.round(singleTurn * 134 / 100) + Math.round(historyDependent * 133 / 100) +
      Math.round(multiTurn * 133 / 100) === score * 4, name + ' split counts');
    const { stepReward, tokensM, requests } = row;
    // Passing requires full credit, so the mean reward cannot be below the pass percentage.
    check(typeof stepReward === 'number' && stepReward >= score && stepReward <= 100 &&
      typeof tokensM === 'number' && Number.isFinite(tokensM) && tokensM >= 0 &&
      typeof requests === 'number' && Number.isSafeInteger(requests) && requests >= 0, name + ' measurements');
    return {
      model: agent, harness: name, setting: row.family, score, preserveSourceNumbers: true,
      metrics: { singleTurn, historyDependent, multiTurn, stepReward, tokensM, requests },
    };
  });
}

const board: Leaderboard = {
  benchmark: 'camact', url: page, feed: site + 'data/leaderboard.js',
  terms: 'The authors publish method results and task counts in two public data files on the project site.',
  harnesses: 'system',
  headline: 'Each system uses DeepSeek-V4.1-Flash as its agent. A task passes when every rubric check earns full credit. Qwen3.8-27B simulates users and judges semantic checks.',
  parts: {
    singleTurn: { name: 'Single-turn', group: 'Interaction setting', note: '134 tasks give the requirements up front.' },
    historyDependent: { name: 'History-dependent', group: 'Interaction setting', note: '133 tasks refer to earlier conversations.' },
    multiTurn: { name: 'Multi-turn', group: 'Interaction setting', note: '133 tasks allow further replies from the user simulator.' },
  },
  stats: {
    stepReward: { name: 'Step reward', unit: 'score', better: 'higher', note: 'Mean weighted rubric score per task, out of 100.' },
    tokensM: { name: 'Agent tokens', unit: 'millions', better: 'lower', note: 'Input and output tokens across the full run.' },
    requests: { name: 'Successful model requests', unit: 'count', better: 'lower', note: 'Total across the full run.' },
  },
  async fetch() {
    // Complete all reads before handing the field watch to the next board.
    const files = await Promise.allSettled([page, site + 'data/benchmark.js', site + 'data/leaderboard.js']
      .map(url => fetchText(url, { redirect: 'error' }, 2, 20_000)));
    const [html, benchmark, results] = files.map(result => {
      if (result.status === 'rejected') throw result.reason;
      return result.value;
    });
    const pageText = html.replace(/\s+/g, ' ');
    check(['../data/benchmark.js', '../data/leaderboard.js', 'as the agent model',
      'Percentage of evaluated tasks that satisfy every rubric check', 'Mean weighted rubric score per task, out of 100',
      'Tokens are cumulative provider-confirmed input and output tokens in millions', 'Requests count successful model calls',
      'Qwen3.8-27B serves as the user simulator and semantic judge at temperature zero',
      '50 generation steps, 10 simulator replies, and 30 minutes', '2,048 tokens per request']
      .every(s => pageText.includes(s)), 'units or protocol');
    return camActRows(benchmark, results);
  },
};
export default board;
