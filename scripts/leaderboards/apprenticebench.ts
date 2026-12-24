// The homepage renders the first 15 CUA runs. Its ResultsSection module imports the full
// snapshot from the changelog module. Neither the API tab nor the changed-ID lists are runs to import.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral, tables } from '../lib/html.ts';
import { requireBoard, unique } from '../lib/boards/published-rankings.ts';

const PAGE = 'https://apprenticebench.com/';
const columns = ['Rank', 'Model', 'Harness', 'Reasoning effort', 'Cumulative success rate', 'Cost per task'];

function one<T>(items: T[], label: string): T {
  requireBoard(items.length === 1, 'ApprenticeBench ' + label);
  return items[0];
}

export function apprenticeAssets(html: string) {
  const files = [...html.matchAll(/<link\b[^>]*\brel="modulepreload"[^>]*\bhref="(\/assets\/(?:ResultsSection|changelog)-[\w-]+\.js)"[^>]*>/g)]
    .map(m => m[1]);
  return {
    results: one(files.filter(file => file.startsWith('/assets/ResultsSection-')), 'results module'),
    changes: one(files.filter(file => file.startsWith('/assets/changelog-')), 'data module'),
  };
}

// Follow the aliases from the selected tab to the exported data. File order and changelog
// entry dates do not identify the snapshot shown by the page.
function binding(names: string, target: string) {
  return one(names.split(',').map(pair => pair.trim().split(/\s+as\s+/))
    .filter(([name, alias = name]) => alias === target), 'module binding')[0];
}

interface Run {
  modelId: string;
  model: string;
  passed: number;
  n: number;
  cost: number;
  costLowerBound: boolean;
  tokens: number;
  harness: string;
  effort: string;
}

export function apprenticeRows(html: string, ui: string, data: string): LeaderboardRow[] {
  requireBoard(/<button\b[^>]*aria-selected="true"[^>]*>CUA<\/button>/.test(html) &&
    html.includes('Every run below completed all 100 tasks') && html.includes('Top 15 in cumulative success rate'),
    'ApprenticeBench CUA scope');
  const day = one([...html.matchAll(/Last updated <time dateTime="(\d{4}-\d\d-\d\d)"/g)], 'update date')[1];
  const source = one([...ui.matchAll(/import\{([^{}]+)\}from"\.\/(changelog-[\w-]+\.js)"/g)], 'data import');
  const tab = one([...ui.matchAll(/\[([\w$]+),[\w$]+\]=\(0,[\w$]+\.useState\)\(\x60cua\x60\),[\w$]+=[\w$]+\[\1\],[\w$]+=([\w$]+)\[\1\]/g)], 'CUA selection');
  requireBoard('/assets/' + source[2] === apprenticeAssets(html).changes && ui.includes('dateTime:' + tab[2] + '.asOf'),
    'ApprenticeBench page and module disagree');
  const exported = binding(source[1], tab[2]);
  const local = binding(one([...data.matchAll(/export\{([^{}]+)\}/g)], 'exports')[1], exported);
  const snapshot = one([...data.matchAll(/(?:^|[,;])(?:(?:var|let|const)\s+)?([\w$]+)=\{asOf:\x60(\d{4}-\d\d-\d\d)\x60,cua:/g)]
    .filter(m => m[1] === local), 'exported snapshot');
  requireBoard(snapshot[2] === day && day >= '2026-11-16' && Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day, 'ApprenticeBench snapshot date');

  // Only accept a flat run array. Decode the bundle's literal syntax without executing it.
  const literal = data.slice(snapshot.index! + snapshot[0].length).match(/^(\[\{[^\[\]]+\}\]),api:\[/)?.[1];
  requireBoard(literal, 'ApprenticeBench CUA array');
  const part = literal.replace(/`([^`\\$]*)`/g, (_, value: string) => JSON.stringify(value))
    .replace(/:!(0|1)/g, (_, value: string) => value === '0' ? ':true' : ':false')
    .replace(/:\.(\d)/g, ':0.$1');
  const ids = new Set<string>();
  const runs = jsLiteral<Run[]>(part, 0);
  const rows = unique(runs.map(r => {
    const id = r.modelId + ':' + r.harness;
    requireBoard([r.modelId, r.model, r.harness, r.effort].every(x => typeof x === 'string' && x.trim() && x === x.trim()) &&
      !ids.has(id) && r.n === 100 && Number.isSafeInteger(r.passed) && r.passed >= 0 && r.passed <= r.n &&
      Number.isSafeInteger(r.tokens) && r.tokens > 0 && Number.isFinite(r.cost) && r.cost > 0 &&
      typeof r.costLowerBound === 'boolean', 'ApprenticeBench invalid or duplicate CUA run');
    ids.add(id);
    // n is exactly 100. Keep total tokens separate from output tokens.
    return { model: r.model, score: r.passed, setting: r.effort, harness: r.harness,
      cost: r.cost, preserveSourceNumbers: true as const, preserveCostPrecision: true as const,
      metrics: { totalTokens: r.tokens, ...(r.costLowerBound ? { costLowerBoundUsd: r.cost } : {}) } };
  }), 38);

  // The page sorts by success, then by cost. It rounds only the displayed price.
  const preview = one(tables(html).filter(t => t[0]?.map(c => c.text).join('|') === columns.join('|')), 'CUA preview').slice(1);
  const ranked = [...runs].sort((a, b) => b.passed - a.passed || a.cost - b.cost);
  requireBoard(preview.length === 15 && preview.every((row, i) => {
    const run = ranked[i];
    const cells = row.map(c => c.text.replace(/(?: [*†])+$/, ''));
    const expected = [String(i + 1), run.model, run.harness, run.effort, run.passed + '%', '$' + run.cost.toFixed(2)];
    return cells.length === expected.length && cells.every((cell, j) => cell === expected[j]);
  }), 'ApprenticeBench coverage or CUA preview mismatch');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'apprenticebench',
  harnesses: 'system',
  url: PAGE,
  feed: PAGE,
  terms: 'Public app bundle; apprenticebench.com has no robots.txt rules and states no terms.',
  headline: 'Computer-use agents complete 100 tasks. Cost per task uses list prices. The cost lower bound column identifies estimates the publisher flags as minimums.',
  stats: {
    costLowerBoundUsd: { name: 'Cost lower bound per task', unit: 'usd' },
    totalTokens: { name: 'Total tokens', unit: 'tokens' },
  },
  async fetch() {
    const html = await fetchText(PAGE);
    const { results, changes } = apprenticeAssets(html);
    return apprenticeRows(html, await fetchText(new URL(results, PAGE).href), await fetchText(new URL(changes, PAGE).href));
  },
};
export default board;
