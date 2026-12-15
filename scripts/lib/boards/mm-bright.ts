import { createHash } from 'node:crypto';
import type { BoardPart, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { tables, text, type Cell } from '../html.ts';
import { notModel } from '../not-models.ts';
import { bodyHooks, fetchText } from '../util.ts';
import { paperHtml } from './arxiv-throttled.ts';

const home = 'https://mm-bright.github.io/';
const feed = home + 'leaderboard.html';
const v3 = 'https://arxiv.org/html/2601.09562v3';
const tasks = {
  1: { target: 'Query → Documents', title: 'Text-only Retrieval', minimum: 14 },
  2: { target: 'Query+Image → Documents', title: 'Multimodal to Text', minimum: 7 },
  3: { target: 'Query+Image → Images', title: 'Image Retrieval', minimum: 7 },
  4: { target: 'Query+Image → Documents+Images', title: 'Full Multimodal', minimum: 5 },
} as const;
type Task = keyof typeof tasks;

// The project overview gives the full domain names and assigns GIS to Software.
// Individual tables move several rows, so join by their printed labels.
const groups = {
  'STEM & Life Sciences': {
    Acad: 'Academia', Bio: 'Biology', Chem: 'Chemistry', Phys: 'Physics', Math: 'Math', Earth: 'Earth Science',
    BioAc: 'Bioacoustics', BioInf: 'Bioinformatics', Med: 'Medical Sciences',
  },
  'Software & Technical Systems': {
    Apple: 'Apple', Ubuntu: 'Ubuntu', BTC: 'Bitcoin', Crypto: 'Cryptography', GIS: 'GIS',
    QC: 'Quantum Computing', Robot: 'Robotics', Sales: 'Salesforce',
  },
  'Social Sciences & Humanities': {
    Econ: 'Economics', Psych: 'Psychology', Phil: 'Philosophy', Law: 'Law', Christ: 'Christianity', Islam: 'Islam',
  },
  'Applied Domains': {
    Aviat: 'Aviation', Game: 'Gaming', PM: 'Project Management', Sustain: 'Sustainability', Travel: 'Travel', Quant: 'Quantitative Finance',
  },
};
const parts: Record<string, BoardPart> = Object.fromEntries(Object.entries(groups).flatMap(([group, labels]) =>
  Object.entries(labels).map(([key, name]) => [key, { group, name }])));
const domains = Object.keys(parts);
const label = (s: string) => s === 'Nomic' ? 'Nomic-Vision' : s === 'Jina CLIP' ? 'Jina-CLIP' : s;
const changed = (field: string): never => { throw new Error('Check MM-BRIGHT ' + field); };

function number(s: string) {
  if (!/^\d{1,3}\.\d$/.test(s) || Number(s) > 100) changed('nDCG@10 value');
  return Number(s);
}

function panel(html: string, id: Task, detail: boolean) {
  const all = [...html.matchAll(/<div\b[^>]*\bid="task(\d+)-content"[^>]*>/g)];
  const match = all.filter(m => m[1] === String(id));
  if (match.length !== 1) changed('task identity');
  const snippet = html.slice(match[0].index, all[all.indexOf(match[0]) + 1]?.index);
  const grids = tables(snippet);
  const intro = text(snippet.split('<table')[0]);
  const cfg = tasks[id];
  const name = detail ? 'Task ' + id + ': ' + cfg.target + ' (' + cfg.title + ')' : cfg.target + ' :';
  if (grids.length !== 1 || !intro.startsWith(name) || (detail && !intro.includes('nDCG@10'))) changed('task scope');
  return grids[0];
}

type Vector = { score: number; values: Record<string, number> };
function grid(cells: Cell[][], paper: boolean) {
  const rows = cells.map(cols => cols.map(c => c.text));
  const keys = rows[0]?.slice(1).map(label);
  if (rows.length !== 35 || rows[0][0] !== 'Domain' || rows.at(-1)![0] !== (paper ? 'Avg.' : 'Average') ||
      !keys?.length || keys.some(k => !k || notModel(k)) || new Set(keys).size !== keys.length) changed('results table');
  const data = new Map<string, string[]>();
  let titles = 0;
  for (const [key, ...values] of rows.slice(1, -1)) {
    if (!values.length && Object.hasOwn(groups, key)) { titles++; continue; }
    if (!Object.hasOwn(parts, key) || data.has(key) || values.length !== keys.length) changed('domain ' + key);
    data.set(key, values);
  }
  if (data.size !== domains.length || titles !== 4 || rows.at(-1)!.length !== keys.length + 1) changed('domain coverage');
  return new Map<string, Vector>(keys.map((key, i) => [key, {
    score: number(rows.at(-1)![i + 1]),
    values: Object.fromEntries(domains.map(d => [d, number(data.get(d)![i])])),
  }]));
}

// Two tasks repeat the original published averages but have inconsistent domain
// cells. Require the same model, headline and reviewed discrepancy set. No
// fallback to an unverified mixture if any discrepancy changes.
const exceptions = {
  1: { table: 'S3.T3.1.1', digest: '62af9488600b115035a22f4957a22373d6b127c09bff65974e0ee3482755194f', count: 11 },
  3: { table: 'S3.T5.2.1', digest: 'a8ff7942cb4be67abec2f09b5aba62fb8cd0d28caac350d403608c082d5f47d1', count: 7 },
};
function reconcile(id: 1 | 3, live: Map<string, Vector>, html: string) {
  const cfg = exceptions[id];
  const tablesWithId = [...html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/g)].filter(t => t[0].includes('id="' + cfg.table + '"'));
  if (tablesWithId.length !== 1 || !html.includes('/abs/2601.09562v3')) changed('v3 table identity');
  const paper = grid(tables(tablesWithId[0][0])[0], true);
  if (paper.size !== cfg.count) changed('original model count');
  const diff: string[] = [];
  for (const [model, original] of paper) {
    const listed = live.get(model);
    if (!listed || listed.score !== original.score) return changed('published average for ' + model);
    for (const key of domains) {
      if (original.values[key] !== listed.values[key]) {
        diff.push([model, key, listed.values[key].toFixed(1), original.values[key].toFixed(1)].join('|'));
      }
    }
  }
  if (diff.length && createHash('sha256').update(diff.sort().join('\n')).digest('hex') !== cfg.digest) changed('domain discrepancies');
  // Use complete vectors from one source. Never substitute individual cells.
  for (const [model, original] of paper) live.set(model, original);
}

function boardDate(value: string) {
  const match = /^(?:[🥇🥈🥉] )?(\d+) ([A-Z][a-z]{2}) (\d{1,2}), (20\d{2})$/u.exec(value);
  if (!match) return changed('published rank and date');
  const month = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').indexOf(match[2]) + 1;
  const day = match[4] + '-' + String(month).padStart(2, '0') + '-' + match[3].padStart(2, '0');
  if (!month || new Date(day).toISOString().slice(0, 10) !== day) changed('listing date');
  return { rank: Number(match[1]), day };
}

export function readMmBright(id: Task, details: string, summary: string, paper?: string): LeaderboardRow[] {
  const live = grid(panel(details, id, true), false);
  if (id === 1 || id === 3) reconcile(id, live, paper ?? '');
  const [header, ...rows] = panel(summary, id, false);
  if (header.map(c => c.text).join('|') !== 'Rank|Model|Type|Avg NDCG@10' ||
      rows.length < tasks[id].minimum || live.size !== rows.length) changed('overview columns or model count');
  let previous = 100;
  return rows.map((row, i) => {
    const [rankDate, model, type, mean] = row.map(c => c.text);
    const { rank, day } = boardDate(rankDate);
    const source = live.get(model);
    if (!source || row.length !== 4 || rank !== i + 1 || !type || type === '-' ||
        number(mean) !== source.score || source.score > previous) return changed('overview row ' + rank);
    live.delete(model);
    const diagnostic = Object.values(source.values).reduce((sum, v) => sum + v, 0) / domains.length;
    // The headline and the per-domain cells both use one decimal place.
    if (Math.abs(source.score - diagnostic) > 0.100001) changed('inconsistent domain scores for ' + model);
    previous = source.score;
    // The overview prints a date under the rank without identifying a run day.
    return { model, setting: type + ' · Listed ' + day, score: source.score, metrics: { publishedRank: rank, ...source.values } };
  });
}

let pages: Promise<[string, string]> | undefined;
let sourcePaper: Promise<string> | undefined;
export function mmBright(id: Task): Leaderboard {
  const note = id === 1 ? ' The original 11 systems use Table 3 in version 3 for domain scores. Later entries use the leaderboard.' :
    id === 3 ? ' Table 5 in version 3 supplies the original domain breakdowns for the seven original entries.' :
    id === 4 ? ' This table uses the current Biology results. The published paper used a different passage lookup for Biology.' : '';
  return {
    benchmark: 'mm-bright-task-' + id, url: feed, feed,
    terms: 'The authors publish the MM-BRIGHT website under CC BY-SA 4.0. The original domain breakdowns for tasks 1 and 3 come from arXiv 2601.09562v3.',
    headline: 'Published average nDCG@10 across 29 domains for Task ' + id + ', ' + tasks[id].target + ', on the 0 to 100 scale.' + note,
    stats: { publishedRank: { name: 'Published rank', unit: 'count', better: 'lower' } },
    parts,
    async fetch() {
      const cached = Boolean(pages);
      pages ??= Promise.all([fetchText(feed), fetchText(home)]).catch(error => { pages = undefined; throw error; });
      const [details, summary] = await pages;
      // The field inventory resets for each board, including those sharing HTML.
      if (cached) for (const observe of bodyHooks) { observe(feed, details); observe(home, summary); }
      if (id === 1 || id === 3) sourcePaper ??= paperHtml(v3).catch(error => { sourcePaper = undefined; throw error; });
      return readMmBright(id, details, summary, id === 1 || id === 3 ? await sourcePaper : undefined);
    },
  };
}
