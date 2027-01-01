// The finds we checked and left out of the catalog (data/reviewed.json `rejected`), grouped by why. A review gave
// each one a reason in its own words. data/left-out-kinds.json sorts those reasons into a few kinds, and a find
// added since then falls back to rules on the reason's words.
import reviewedJson from '../../data/reviewed.json';
import kindsJson from '../../data/left-out-kinds.json';
import benchmarksJson from '../../data/benchmarks.json';
import { graduatedLookup } from './graduated.ts';

export type Kind = 'unused' | 'narrow' | 'thin' | 'scoring' | 'copy' | 'dupe' | 'training' | 'notbench' | 'scores' | 'other';

export const KINDS: { id: Kind; name: string; blurb: string; are?: string }[] = [
  { id: 'unused', name: 'Too little use', blurb: 'Few users, stars or upvotes, and no lab, leaderboard or established group behind it yet.', are: "had too little use" },
  { id: 'narrow', name: 'Too narrow', blurb: 'A specialized task outside general AI ability, such as telling bird species apart by their calls.', are: "were too narrow" },
  { id: 'thin', name: 'Too thin to rank models', blurb: 'A handful of items, unrelated tasks, or scoring the page never explains.', are: "were too thin to rank models" },
  { id: 'scoring', name: 'Scoring we can\'t trust', blurb: 'A grader that accepts wrong answers, a judge with no check on it, or a score almost no model can earn.', are: "had scoring we can't trust" },
  { id: 'copy', name: 'A copy or part of another test', blurb: 'Ports, re-uploads, subsets, harder tiers and single parts of a larger suite.', are: "are copies or parts of another test" },
  { id: 'dupe', name: 'Already in the catalog', blurb: 'The test, or the score, is recorded under another name.', are: "are already in the catalog" },
  { id: 'training', name: 'Training data, not a test', blurb: 'Training sets and environments with no held-out evaluation.', are: "are training data, not tests" },
  { id: 'notbench', name: 'Not a benchmark', blurb: 'Methods, products, tools, surveys and demos.', are: "aren't benchmarks" },
  { id: 'scores', name: 'No scores to show', blurb: 'No results for named models.', are: "had no scores to show" },
  { id: 'other', name: 'Other reasons', blurb: '' },
];

export interface LeftOut {
  name: string;
  url: string | null;
  reason: string;
  date: string;
  kind: Kind;
}

// rules for finds the sorted file doesn't cover yet, tried in order
const RULES: [Kind, RegExp][] = [
  ['dupe', /already (recorded|in the catalog|carries|cataloged|covered)|existing (record|system-card|launch)|duplicat|renamed|copy of|under benchmark id/],
  ['copy', /\bports?\b|adapter|re-?packag|mirror|re-?upload|subset|component of|split of|variant of|tier of|\bmini\b/],
  ['training', /training|reinforcement learning|held-out|reward/],
  ['notbench', /not a (new |reusable |model )?(benchmark|evaluation|test)|not an evaluation|method evaluated|vendor|survey|hobby project|demonstration/],
  ['scores', /no (readable |usable |public )?scores?|names no models|no per-model|paid evaluation/],
  ['thin', /\b(one|two|three|a few|few|single) (elementary )?(prompts?|questions?|items?|tasks?|quer(y|ies))\b|unrelated (prompts|tasks)|without (describing|documenting)|hard to interpret|never explains|no coverage|meaningful overall score|grader works/],
  ['scoring', /substring|judge scores?|grader (accepts|can)|earns? zero|almost every model gets|accepts an answer/],
  ['unused', /stars|upvotes|no outside use|no users|no current model|inclusion test|too new|too small|no reuse/],
  ['narrow', /narrow|specialized|outside general|species|shared task/],
];
const guess = (reason: string): Kind => RULES.find(([, re]) => re.test(reason.toLowerCase()))?.[0] ?? 'other';

// review labels that are ours, not the reader's: "criteria: " and "Kaggle community review (q2, grade 2, reject): "
const plain = (reason: string) => reason.replace(/^(criteria:|kaggle community review \([^)]*\):)\s*/i, '');

const sorted = (kindsJson as { kinds: Record<string, Kind> }).kinds;
const keyOf = (name: string, date: string) => `${name}|${date}`;

let cache: LeftOut[] | null = null;
export function leftOut(): LeftOut[] {
  if (cache) return cache;
  const rows = (reviewedJson as { rejected: { name: string; url?: string | null; reason: string; date: string }[] }).rejected;
  const graduated = graduatedLookup(benchmarksJson as unknown as Parameters<typeof graduatedLookup>[0]);
  cache = rows
    .filter((r) => !graduated(r))
    .map((r) => ({ name: r.name, url: r.url ?? null, reason: plain(r.reason), date: r.date, kind: sorted[keyOf(r.name, r.date)] ?? guess(r.reason) }))
    .sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name));
  return cache;
}

/** Each kind with its finds, the largest first and "Other reasons" last. */
export function leftOutByKind() {
  const all = leftOut();
  return KINDS.map((k) => ({ ...k, rows: all.filter((r) => r.kind === k.id) }))
    .filter((g) => g.rows.length)
    .sort((a, b) => Number(a.id === 'other') - Number(b.id === 'other') || b.rows.length - a.rows.length);
}

/** A review sometimes left out a whole group in one row ("Awesome-CUA low-traction benchmarks (AppSim-Bench, ...)"):
 *  its label, and the names it lists. */
export function splitName(n: string): { label: string; list?: string; count?: number } {
  if (n.length <= 100) return { label: n };
  const c = n.indexOf(': ');
  const p = n.indexOf(' (');
  const [label, rest] = c > 0 && c < 160 ? [n.slice(0, c), n.slice(c + 2)] : p > 0 && p < 160 ? [n.slice(0, p), n.slice(p + 2).replace(/\)$/, '')] : [`${n.slice(0, 90)}…`, n];
  const list = rest.replace(/\s+([;,])/g, '$1').replace(/\s+/g, ' ').trim();
  const count = list.split(/;\s|,\s/).length;
  // a long name that is not a list of names stays whole
  return count >= 2 ? { label, list, count } : { label: n };
}
