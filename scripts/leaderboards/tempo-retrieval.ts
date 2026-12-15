import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const site = 'https://tempo-bench.github.io/';
const board = site + 'leaderboard.html';
const domains = ['Bitcoin', 'Cardano', 'Iota', 'Monero', 'Economics', 'History', 'Law', 'Politics', 'Genealogy', 'Quant', 'Travel', 'Workplace', 'HSM'];
const names = ['Contriever', 'BGE', 'Inst-L', 'SBERT', 'Qwen', 'GritLM', 'E5', 'SFR', 'Rader', 'ReasonIR', 'DiVeR'];
const types = ['Dense <1B', 'Dense >1B', 'Reasoning', 'Sparse'];

// The runner passes the model key to retrievers.py. Its bge, contriever and e5
// branches load one fixed checkpoint each. GritLM has an override and the runner
// lists both qwen and qwen2. Do not infer their versions from these labels.
const aliases = {
  BGE: 'bge-large-en-v1-5',
  Contriever: 'contriever-msmarco',
  E5: 'e5-mistral-7b-instruct',
};

function checked(html: string, size: number) {
  const page = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');
  const grids = tables(page).map(table => table.map(row => row.map(c => c.text)));
  if (grids.length !== size || grids.flat().length !== (page.match(/<tr\b/gi) ?? []).length ||
      grids.flat(2).length !== (page.match(/<t[hd]\b/gi) ?? []).length) {
    throw new Error('TEMPO: incomplete board');
  }
  return grids;
}
function score(cell: string) {
  if (!/^(?:0|[1-9]\d?|100)(?:\.\d+)?$/.test(cell) || Number(cell) > 100) throw new Error('TEMPO: invalid percentage');
  return Number(cell);
}
function ranked(grid: string[][], normal: boolean) {
  const header = 'Rank|Model|Type|Avg NDCG@10' + (normal ? '|TP@10|TC@10' : '');
  if (grid.shift()?.join('|') !== header) throw new Error('TEMPO: changed ranking columns');
  const rows = new Map<string, { type: string; value: number; tp?: number; tc?: number }>();
  const ranks = new Set<number>();
  for (const cells of grid) {
    const [order, model, type, value, tp, tc] = cells;
    const rank = order.replace(/^[🥇🥈🥉]\s*/u, '');
    if (cells.length !== (normal ? 6 : 4) || !model || rows.has(model) || !types.includes(type) ||
        !/^[1-9]\d*$/.test(rank) || Number(rank) > grid.length || ranks.has(Number(rank))) {
      throw new Error('TEMPO: invalid ranking');
    }
    ranks.add(Number(rank));
    const expected = names.indexOf(model);
    if (expected >= 0 && type !== types[expected < 4 ? 0 : expected < 8 ? 1 : 2]) throw new Error('TEMPO: changed model class');
    if (model === 'BM25' && type !== 'Sparse') throw new Error('TEMPO: changed baseline class');
    rows.set(model, { type, value: score(value), ...(normal && !(model === 'SFR' && tp === '-' && tc === '-') ? { tp: score(tp), tc: score(tc) } : {}) });
  }
  if (![...names, 'BM25'].every(n => rows.has(n))) throw new Error('TEMPO: incomplete board');
  return rows;
}
function parse(index: string, details: string): LeaderboardRow[] {
  if (!index.includes('github.com/tempo-bench/Tempo') || !index.includes('huggingface.co/datasets/tempo26/Tempo') ||
      !index.includes('Task 1: Normal Query') || !index.includes('Task 2: Step-wise Retrieval') ||
      !index.includes('Query+Step strategy across all 13') || !details.includes('TEMPO Benchmark - Detailed Leaderboard')) {
    throw new Error('TEMPO: incomplete board or changed protocol');
  }
  const [normal, step] = checked(index, 2);
  const query = ranked(normal, true), stepwise = ranked(step, false);
  const [parts, times] = checked(details, 3);
  const [domain, ...labels] = parts.shift() ?? [];
  if (domain !== 'Domain' || labels.pop() !== 'Avg.' || new Set(labels).size !== labels.length ||
      !names.every(n => labels.includes(n)) || labels.some(n => !query.has(n))) {
    throw new Error('TEMPO: invalid domain columns');
  }
  const scores = new Map<string, number[]>();
  for (const [name, ...cells] of parts) {
    if (!cells.length && ['Blockchain', 'Social Sciences', 'Applied', 'STEM'].includes(name)) continue;
    if (![...domains, 'Average'].includes(name) || scores.has(name) || cells.length !== labels.length + 1) {
      throw new Error('TEMPO: invalid domain row');
    }
    scores.set(name, cells.map(score));
  }
  if (scores.size !== domains.length + 1) throw new Error('TEMPO: incomplete board');
  if (times[0]?.length !== 6 || times.shift()?.join('|') !== 'Model|Type|TP@10|TR@10|TC@10|NDCG|FC@10') throw new Error('TEMPO: changed temporal columns');
  const temporal = new Map<string, Record<string, number>>();
  for (const [model, ...cells] of times) {
    if (!cells.length && ['Sparse Model', 'Open-sourced Models (<1B)', 'Open-sourced Models (>1B)', 'Reasoning Models (>1B)'].includes(model)) continue;
    const base = query.get(model);
    if (!base || temporal.has(model) || cells.length !== 5 || cells.shift() !== base.type) throw new Error('TEMPO: invalid temporal row');
    const [precision, relevance, coverage, fullCoverage] = cells.map(score);
    if (precision !== base.tp || coverage !== base.tc) throw new Error('TEMPO: inconsistent temporal scores');
    temporal.set(model, { precision, relevance, coverage, fullCoverage });
  }
  if (stepwise.size !== query.size) throw new Error('TEMPO: different submission sets');
  const rows: LeaderboardRow[] = [];
  for (const [model, base] of query) {
    const other = stepwise.get(model);
    if (!other || other.type !== base.type || (base.tp !== undefined && !temporal.has(model))) throw new Error('TEMPO: incomplete board');
    const col = labels.indexOf(model);
    if (col < 0 && model !== 'BM25') throw new Error('TEMPO: missing domains for ' + model);
    if (col >= 0 && scores.get('Average')![col] !== base.value) throw new Error('TEMPO: inconsistent average');
    const metrics: Record<string, number> = { stepwise: other.value, ...temporal.get(model) };
    // The detailed page omits BM25. Its 13 scores come from the authors' README.
    // Do not carry old domain scores across a change in the published average.
    if (col < 0 && base.value !== 10.8) throw new Error('TEMPO: recheck BM25');
    const sparse = [6.2, 13.4, 9.7, 2.8, 5.8, 9.2, 12.7, 32.7, 13.3, 2.5, 4.6, 6.2, 21.2];
    domains.forEach((name, i) => { metrics[name.toLowerCase()] = col < 0 ? sparse[i] : scores.get(name)![col]; });
    rows.push({ model, score: base.value, metrics });
  }
  return rows;
}
export default {
  benchmark: 'tempo-retrieval',
  url: board,
  feed: site,
  aliases,
  terms: 'The TEMPO authors publish the two rankings on their project site and the BM25 domain scores in the README at github.com/tempo-bench/Tempo.',
  headline: 'The authors report mean NDCG@10 across 13 domains for normal queries. Step-wise retrieval uses the same domains with intermediate steps and appears separately.',
  parts: Object.fromEntries(domains.map(name => [name.toLowerCase(), { name, group: 'Domain' }])),
  stats: {
    stepwise: { name: 'Step-wise NDCG@10', unit: '%', better: 'higher', note: 'The second task adds a retrieval plan to the query.' },
    precision: { name: 'Temporal precision at 10', unit: '%', better: 'higher' },
    relevance: { name: 'Temporal relevance at 10', unit: '%', better: 'higher' },
    coverage: { name: 'Temporal coverage at 10', unit: '%', better: 'higher' },
    fullCoverage: { name: 'NDCG@10 with full coverage', unit: '%', better: 'higher' },
  },
  async fetch() {
    const summary = await fetchText(site, { redirect: 'error' }, 1);
    const details = await fetchText(board, { redirect: 'error' }, 1);
    return parse(summary, details);
  },
} satisfies Leaderboard;
