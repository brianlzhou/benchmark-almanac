// Yao et al.'s Dr. Bench, distinct from ServiceNow's enterprise DRBench (2510.00172).
import { createHash } from 'node:crypto';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../src/lib/measure-tables.ts';
import { uncertain } from '../lib/boards/arxiv-span-tables.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { tables, text } from '../lib/html.ts';
import { today } from '../lib/util.ts';
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';

const benchmark = 'dr-bench-deep-research';
const feed = 'https://arxiv.org/html/2510.02190v2';
const ids = ['S4.T1', 'S5.T2', 'S5.T3', 'A1.T4', 'A5.T5'];
// Hash visible cells, including the headings and missing values. arXiv can change its navigation and styling.
const digest = 'ca12a78b522dc27566af0aef4fa872f3837961222973af0484da0e8e2071d66a';

// Section 5.1 gives the setups. Appendix E maps Table 5's abbreviations to Table 1, including GEM before O4D.
const systems: [code: string, label: string, setup: string, product?: string][] = [
  ['QWE', 'Qwen-deep-research', 'Deep research', 'qwen-deep-research'],
  ['SON', 'Sonar-deep-research', 'Deep research', 'perplexity'],
  ['O3D', 'o3-deep-research-2025-06-26', 'Deep research', 'openai-deep-research'],
  ['KIM', 'Kimi-K2-0905-preview', 'Agent'],
  ['GRO', 'Grok-4-0709-search', 'Deep research'],
  ['GEM', 'Gemini-2.5-pro', 'Web search'],
  ['O4D', 'o4-mini-deep-research-2025-06-26', 'Deep research', 'openai-deep-research'],
  ['GT5', 'GPT-5-2025-08-07', 'Web search'],
  ['G4O', 'GPT-4o-search-preview-2025-03-11', 'Web search'],
  ['G41', 'GPT-4.1-2025-04-14', 'Web search'],
  ['OPU', 'Claude-opus-4-1-20250805', 'Web search'],
  ['SO4', 'Claude-sonnet-4-20250514', 'Web search'],
  ['S37', 'Claude-3-7-sonnet-20250219', 'Web search'],
];
const domains = [
  'Academia & Research', 'News & Current Affairs', 'Sports & Competitions', 'Commonsense & Education',
  'Law & Politics', 'Business & Finance', 'Technology Intelligence', 'Environment & Sustainability',
  'History & Social Sciences', 'Health & Medicine',
];
const domainCode = (n: number) => String(n).padStart(2, '0');
const parts: Record<string, BoardPart> = Object.fromEntries(domains.map((name, i) =>
  ['domain' + domainCode(i + 1), { name, group: 'Domain', unit: 'score', better: 'higher', note: 'IntegratedScore for this domain in Table 5.' }]));
const components: MeasureColumn[] = [
  { name: 'Quality', definition: 'Equal weights for task-specific rubrics and general report quality.', unit: 'score', kind: 'score', better: 'higher' },
  { name: 'Topical focus', definition: 'One minus semantic drift. Missing key topics and including off-topic material reduce this score.', unit: 'score', kind: 'score', better: 'higher' },
  { name: 'TrustworthyBoost', definition: 'Multiplier for matching the reference links or their hostnames, from 1 to 1.2.', unit: 'score', kind: 'score', better: 'higher' },
];
const componentKeys = ['quality', 'focus', 'trustworthyBoost'];
const stat = (name: string, definition: string): MeasureColumn => ({ name, definition, unit: 'count', kind: 'stat', better: null });

function check(ok: unknown, issue: string): asserts ok {
  if (!ok) throw new Error('Dr. Bench: ' + issue);
}
function value(cell: string, max = Infinity, min = 0): number {
  const n = Number(cell);
  check(/^\d+\.\d{4}$/.test(cell) && Number.isFinite(n) && n >= min && n <= max, 'bad result cell');
  return n;
}
function count(cell: string) {
  check(/^[1-9]\d*$/.test(cell) && Number.isSafeInteger(Number(cell)), 'bad count');
  return Number(cell);
}
const bounds = [1, 1, 1.2, 120];
const metric = (cell: string, i: number) => value(cell, bounds[i], i === 2 ? 1 : 0);
type Resolver = (name: string) => string | undefined;

// Validate the five tables together. MIX repeats the overall results and provides a check on all 13 columns.
export function drBenchResults(data: string[][][], resolve: Resolver, retrieved: string) {
  const [main, actions, links, tasks, domainsTable] = data;
  check(data.length === 5 && main.length === 14 && actions.length === 5 && links.length === 3 &&
    tasks.length === 13 && domainsTable.length === 45, 'table coverage changed');
  check(main[0].join('|') === 'Models|Quality ↑|1 − SDrift ↑|TBoost ↑|InteScore ↑|Usage|C/Token ↓' &&
    actions[0].join('|') === 'Models|ReasonTimes|SearchTimes' && links[0].join('|') === 'Models|num retr|num anno|RIndex ↓' &&
    tasks[0].join('|') === 'Code|Domain|Description|Count' &&
    domainsTable[0].join('|') === ['D', 'M', ...systems.map(([code]) => code)].join('|'), 'table headings changed');

  const rows = systems.map(([code, label, setup], i) => {
    const row = main[i + 1];
    check(row.length === 7 && row[0] === label, 'Table 1 identity changed for ' + code);
    const [quality, focus, trustworthyBoost, score] = row.slice(1, 5).map(metric);
    const metrics: Record<string, number> = { quality, focus, trustworthyBoost, usageTokens: count(row[5]), contributionPerToken: value(row[6]) };
    // Keep the API version visible even when the catalog groups snapshots under one product.
    const setting = /-\d{4}-\d\d-\d\d$|-\d{8}$|-\d{4}-preview$/.test(label) ? setup + ' (' + label + ')' : setup;
    return { model: uncertain(label), setting, score, metrics, preserveSourceNumbers: true } satisfies LeaderboardRow;
  });

  const evidence = (i: number, values: (number | null)[]): MeasureRow => {
    const [, label, , productId] = systems[i];
    const model = resolve(rows[i].model);
    return { label, ...(model ? { model } : {}), ...(productId ? { productId } : {}), setting: rows[i].setting, values };
  };
  const short = new Map([['GPT-4.1', 'G41'], ['GPT-5', 'GT5'], ['o3-dr', 'O3D'], ['o4-mini-dr', 'O4D']]);
  function openAI(row: string[], expected: string, width: number) {
    const i = systems.findIndex(([code]) => code === short.get(row[0]));
    check(row.length === width && i >= 0 && row[0] === expected, 'OpenAI comparison changed');
    return i;
  }

  const taskRows = ['Unclassified', ...domains].map((name, i) => {
    const row = tasks[i + 1];
    check(row.length === 4 && row[0] === domainCode(i) && row[1] === name, 'Table 4 domain changed');
    return { label: row[0] + ' ' + name, values: [count(row[3])] };
  });
  check(tasks[12].join('|') === 'Summary|214' && taskRows.reduce((sum, r) => sum + r.values[0], 0) === 214, 'prompt total changed');
  taskRows.push({ label: 'All prompts', values: [count(tasks[12][1])] });
  const supplemental: MeasureTable[] = [
    {
      key: 'reasoning-search', title: 'Reasoning and search activity', source: feed + '#S5.T2', locator: 'Table 2', retrieved,
      condition: 'The authors report average counts for four OpenAI systems. They give no reasoning count for GPT-4.1.',
      columns: [stat('ReasonTimes', 'Mean reasoning steps per report.'), stat('SearchTimes', 'Mean searches per report.')],
      rows: actions.slice(1).map((row, j) => {
        const i = openAI(row, ['GPT-4.1', 'GPT-5', 'o3-dr', 'o4-mini-dr'][j], 3);
        check((row[1] === 'Unavailable') === (j === 0), 'reasoning count availability changed');
        return evidence(i, [j === 0 ? null : value(row[1]), value(row[2])]);
      }),
    },
    {
      key: 'retrieval', title: 'Retrieved links and annotations', source: feed + '#S5.T3', locator: 'Table 3', retrieved,
      condition: 'Only the two OpenAI deep research systems have these measurements.',
      note: 'Section 4.5 divides the annotation count by the retrieved link count plus one. The table gives the index separately.',
      columns: [stat('Retrieved links', 'Mean number of links the system retrieved.'), stat('Annotations', 'Mean number of annotations in the report.'),
        { name: 'RetrievalIndex', definition: 'The authors interpret a lower index as more selective use of links.', unit: 'score', kind: 'stat', better: 'lower' }],
      rows: links.slice(1).map((row, j) =>
        evidence(openAI(row, ['o4-mini-dr', 'o3-dr'][j], 4), [value(row[1]), value(row[2]), value(row[3], 1)])),
    },
    {
      key: 'prompt-counts', title: 'Prompts by domain', source: feed + '#A1.T4', locator: 'Table 4', retrieved,
      condition: 'The 214 prompts include three unclassified prompts. Table 5 gives no separate scores for those three.',
      columns: [stat('Prompts', 'Number of prompts in this domain or in the whole benchmark.')], rows: taskRows,
    },
  ];

  for (let i = 0; i <= domains.length; i++) {
    const domain = i === domains.length ? 'MIX' : domainCode(i + 1);
    const block = ['QUA', 'SDR', 'TBO', 'ITS'].map((name, j) => {
      const row = domainsTable[1 + 4 * i + j];
      check(row.length === 15 && row[0] === (j ? '' : domain) && row[1] === name, 'Table 5 structure changed in ' + domain);
      return row.slice(2).map(cell => metric(cell, j));
    });
    const results = rows.map((r, col) => {
      const [quality, focus, boost, score] = block.map(line => line[col]);
      if (domain === 'MIX') {
        check(score === r.score && quality === r.metrics.quality && focus === r.metrics.focus &&
          boost === r.metrics.trustworthyBoost, 'Table 5 MIX disagrees with Table 1 for ' + r.model);
      } else r.metrics['domain' + domain] = score;
      return evidence(col, [quality, focus, boost]);
    });
    if (domain !== 'MIX') supplemental.push({
      key: 'domain-' + domain, title: domains[i] + ' components', source: feed + '#A5.T5', locator: 'Table 5, domain ' + domain, retrieved,
      condition: 'The authors report these components for ' + taskRows[i + 1].values[0] + ' prompts. The domain score appears under Parts.',
      columns: components, rows: results,
    });
  }
  return { rows, tables: { [benchmark]: supplemental } };
}

export function readDrBench(html: string, resolve: Resolver, retrieved: string) {
  const page = html.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  check(page.includes('arXiv:2510.02190v2 [cs.AI] 29 Jan 2026') &&
    text(page.match(/<title\b[^>]*>[\s\S]*?<\/title>/i)?.[0] ?? '').startsWith('Dr. Bench: A Multidimensional Evaluation for Deep Research Agents'),
    'unexpected paper or revision');
  const figures = [...page.matchAll(/<figure\b([^>]*)>([\s\S]*?)<\/figure>/gi)];
  const data = ids.map(id => {
    const matches = figures.filter(([, attrs]) => attrs.includes('id="' + id + '"'));
    check(matches.length === 1, 'expected one figure ' + id);
    // LaTeXML embeds a TeX copy of the displayed math inside each annotation.
    const grids = tables(matches[0][2].replace(/<annotation\b[^>]*>[\s\S]*?<\/annotation>/gi, ''));
    check(grids.length === 1, 'expected one table in ' + id);
    return grids[0].map(row => row.map(cell => cell.text));
  });
  check(createHash('sha256').update(JSON.stringify(data)).digest('hex') === digest, 'published tables changed');
  return drBenchResults(data, resolve, retrieved);
}

export default {
  benchmark, feed, url: feed + '#S4.T1', static: 'paper',
  terms: 'Yao and colleagues publish these tables on arXiv. The reader uses the public HTML version and observes the crawl delay.',
  headline: 'Table 1 reports the mean IntegratedScore. For each report, the authors multiply quality by topical focus, TrustworthyBoost and 100.',
  parts,
  stats: {
    ...Object.fromEntries(components.map((c, i) => [componentKeys[i], { name: c.name, unit: c.unit, better: 'higher', note: c.definition }])),
    usageTokens: { name: 'Token usage per report', unit: 'tokens', note: 'Table 1 gives 25,038 tokens for o3. Section 5.2 says about 23,000.' },
    contributionPerToken: { name: 'Contribution per token', note: 'Table 1 points down, while Section 4.5 favors higher information density. The authors average ratios across prompts.' },
  },
  async fetchWithTables(resolve, retrieved) { return readDrBench(await paperHtml(feed), resolve, retrieved); },
  async fetch() { return readDrBench(await paperHtml(feed), () => undefined, today()).rows; },
} satisfies Leaderboard;
