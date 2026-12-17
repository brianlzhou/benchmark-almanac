import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText, parseCsv } from '../util.ts';
import { entries, releases } from './livebench-v1-entries.ts';

type DateKey = keyof typeof releases;
const names: Record<string, string> = {
  IF: 'Instruction following', LCB_generation: 'LCB generation', AMPS_Hard: 'AMPS Hard',
  math_comp: 'Math competition', cta: 'CTA', tablejoin: 'Table join', tablereformat: 'Table reformat',
  javascript: 'JavaScript', typescript: 'TypeScript', python: 'Python',
};

// The v1 date selects a question set. It need not be the model's release or run date.
export function releaseGroups(date: DateKey): Record<string, string[]> {
  const reasoning = [date < '2025-04-02' ? 'web_of_lies_v2' : date < '2025-11-25' ? 'web_of_lies_v3' : 'theory_of_mind', 'zebra_puzzle'];
  if (date >= '2024-07-26') reasoning.push('spatial');
  if (date >= '2025-12-23') reasoning.push('logic_with_navigation');
  const newer = date >= '2025-04-25', last = date === '2026-01-08';
  return {
    Reasoning: reasoning,
    Coding: newer ? ['code_generation', 'code_completion'] : ['LCB_generation', 'coding_completion'],
    ...(date >= '2025-05-30' ? { 'Agentic Coding': ['javascript', 'typescript', 'python'] } : {}),
    Mathematics: ['AMPS_Hard', ...(last ? ['integrals_with_game'] : []), 'math_comp', 'olympiad'],
    'Data Analysis': [...(last ? ['consecutive_events'] : newer ? [] : ['cta']), 'tablejoin', 'tablereformat'],
    Language: ['connections', 'plot_unscrambling', 'typos'],
    IF: ['paraphrase', 'simplify', 'story_generation', 'summarize'],
  };
}

// The publisher's client only ranks models in its directory. For the remaining
// CSV rows, the catalog shows the original task columns in a separate table.
export function releaseEntries(date: DateKey) {
  return Object.fromEntries(releases[date].filter(id => Object.hasOwn(entries, id)).map(id => [id, entries[id]]));
}

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
// The undelimited gaps in this particular row make column alignment unknowable.
// Require a fresh review if the maintainer changes the row or its length.
const shortRow = 'nemotron-3-super-120b-a12b,87.0,39.13,69.014,24.0,0.0,6.0,0.0,60.784,23.582,29.133,10.23,36.083,46.0,36.75,42.133,7.827,58.824,7.692,56.0,0.25';

export function parseRelease(date: DateKey, table: string, categories: string): LeaderboardRow[] {
  const groups = releaseGroups(date), tasks = Object.values(groups).flat();
  const cats = JSON.parse(categories);
  if (!cats || Object.keys(cats).length !== Object.keys(groups).length ||
      Object.entries(groups).some(([k, v]) => JSON.stringify(cats[k]) !== JSON.stringify(v)))
    throw new Error('Changed LiveBench ' + date + ' category map');
  const [head, ...lines] = table.replace(/\r?\n$/, '').split(/\r?\n/);
  const cols = head.split(',');
  const partial = date === '2026-01-08';
  if (table.includes('"') || cols.length !== tasks.length + 1 || cols[0] !== 'model' ||
      tasks.some(k => !cols.includes(k)) || (partial && !lines.includes(shortRow)) ||
      lines.some(line => line.split(',').length !== cols.length && !(partial && line === shortRow)))
    throw new Error('Changed LiveBench ' + date + ' CSV columns');
  const expected = new Set<string>(releases[date]);
  const rows = parseCsv(table);
  if (rows.length !== expected.size || rows.some(r => !expected.delete(r.model)))
    throw new Error('Missing, duplicate or unknown LiveBench ' + date + ' entry');

  const out: LeaderboardRow[] = [];
  for (const row of rows) {
    const id = row.model;
    if (partial && id === 'nemotron-3-super-120b-a12b') continue;
    const metrics: Record<string, number> = {};
    // LiveBench ga() skips blanks. Only one explicit missing cell has been verified.
    const means = Object.entries(groups).map(([category, keys]) => {
      const values: number[] = [];
      for (const k of keys) {
        if (date === '2024-11-25' && id === 'phi-3-small-8k-instruct' && k === 'connections') {
          if (row[k] !== '') throw new Error('Changed LiveBench Connections coverage');
          continue;
        }
        const value = Number(row[k]);
        if (!/^\d+(?:\.\d+)?$/.test(row[k]) || !Number.isFinite(value) || value > 100)
          throw new Error('Invalid LiveBench ' + date + ' score for ' + id + ' ' + k);
        metrics['suite:' + k] = value;
        values.push(value);
      }
      return metrics[category] = mean(values);
    });
    if (!Object.hasOwn(entries, id)) continue;
    const { name, setting, open } = entries[id];
    // Na() rounds once, after averaging all category means. Its two special
    // Grok 3 identifiers are absent from these releases.
    out.push({ model: name ?? id, setting, ...(open ? { open } : {}), score: Number(mean(means).toFixed(2)), metrics });
  }
  return out;
}

export function liveBenchRelease(date: DateKey): Leaderboard {
  const groups = releaseGroups(date);
  const prefix = 'https://livebench.ai/v1/', slug = date.replaceAll('-', '_');
  const scores = prefix + 'table_' + slug + '.csv', taxonomy = prefix + 'categories_' + slug + '.json';
  const parts = Object.fromEntries(Object.keys(groups).map(k => [k, { name: names[k] ?? k, group: 'Category' }]));
  for (const k of Object.values(groups).flat()) {
    const name = names[k] ?? k[0].toUpperCase() + k.slice(1).replaceAll('_', ' ');
    parts['suite:' + k] = { name, group: 'Task' };
  }
  const n = Object.keys(groups).length;
  return {
    benchmark: 'livebench-1-0-' + date,
    url: 'https://livebench.ai/#/release/' + date,
    feed: scores,
    terms: 'LiveBench publishes its dated v1 results and category definitions on livebench.ai.',
    headline: 'LiveBench averages available task scores within each category and gives all ' + n + ' categories equal weight.' +
      ' We include the fine-tunes and settings that the default view hides.' +
      (date === '2024-11-25' ? ' Phi-3 Small 8K lacks a Connections score.' : ''),
    aliases: Object.fromEntries(Object.entries(releaseEntries(date)).flatMap(([id, v]) => v.alias ? [[id, v.alias]] : [])),
    parts,
    exactMetrics: Object.keys(parts),
    async fetch() {
      const table = await fetchText(scores, {}, 1);
      await new Promise(resolve => setTimeout(resolve, 1100));
      return parseRelease(date, table, await fetchText(taxonomy, {}, 1));
    },
  };
}
