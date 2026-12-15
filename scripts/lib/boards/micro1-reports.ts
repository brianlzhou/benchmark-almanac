import type { LeaderboardRow } from '../../leaderboards/types.ts';

type Row = { name: string; score: number; benchmarks?: Record<string, number> };
type Chart = {
  defaultTab: string;
  tabs: { id: string; rows: Row[]; overall?: { id: string; metric: string }; benchmarks?: { id: string }[] }[];
};

function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error('micro1: ' + reason);
}

// A redirect can serve a directory with unrelated score bars. Check the document,
// card and exact assignment before passing only its object to the data reader.
export function reportCard(html: string, url: string, id: 'finance' | 'medical-index', read: (s: string, from: number) => unknown): unknown {
  const links = (html.match(/<link\b[^>]*>/gi) ?? []).filter(line => /\srel=["']canonical["']/i.test(line));
  check(links.length === 1 && links[0].match(/\shref=["']([^"']+)["']/i)?.[1] === url, 'unexpected report URL');
  check(html.includes('data-benchmark-id="' + id + '"'), 'wrong report card');
  const prefix = 'window.benchmarks_data["' + id + '"]';
  let at = html.indexOf(prefix);
  const cards: unknown[] = [];
  while (at >= 0) {
    const after = at + prefix.length;
    const assignment = html.slice(after).match(/^\s*=\s*(?=\{)/);
    if (/^\s*=(?!=)/.test(html.slice(after))) {
      check(assignment, 'unexpected chart assignment');
      cards.push(read(html, after + assignment[0].length));
    }
    at = html.indexOf(prefix, after);
  }
  check(cards.length && cards.every(c => JSON.stringify(c) === JSON.stringify(cards[0])), 'missing or conflicting chart data');
  return cards[0];
}

function rate(v: unknown) {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;
}

function tab(data: unknown, expected: string, id: string, minimum: number) {
  const chart = data as Chart;
  check(chart?.defaultTab === expected && Array.isArray(chart.tabs), 'changed headline');
  const tabs = chart.tabs.filter(t => t.id === id);
  check(tabs.length === 1 && Array.isArray(tabs[0].rows) && tabs[0].rows.length >= minimum, 'missing or incomplete ' + id);
  const rows = tabs[0].rows;
  check(rows.every(r => typeof r?.name === 'string' && r.name && r.name.trim() === r.name && rate(r.score)), 'invalid ' + id + ' row');
  check(new Set(rows.map(r => r.name.toLowerCase())).size === rows.length, 'duplicate ' + id + ' name');
  return tabs[0];
}

export function financeRows(data: unknown): LeaderboardRow[] {
  const best = tab(data, 'best-at-3', 'best-at-3', 17).rows;
  const mean = new Map(tab(data, 'best-at-3', 'mean', 17).rows.map(r => [r.name, r.score]));
  check(best.length === mean.size, 'different finance rosters');
  return best.map(r => {
    const meanScore = mean.get(r.name);
    check(meanScore !== undefined && meanScore <= r.score, 'unpaired or inconsistent finance scores');
    const effort = r.name.match(/ \(([^()]+)\)$/);
    return { model: effort ? r.name.slice(0, -effort[0].length) : r.name, setting: effort?.[1], score: r.score, trials: 3, metrics: { meanScore } };
  });
}

// The retained index has two components. A three-component chart is a different
// series even if its first two component scores happen to match.
function twoComponents(keys: string[]) {
  return keys.length === 2 && keys.includes('pathologybench') && keys.includes('pharmabench');
}

export function medicalRows(data: unknown): LeaderboardRow[] {
  const scores = tab(data, 'overall', 'scores', 14);
  check(scores.overall?.id === 'overall' && scores.overall.metric === 'Composite', 'missing composite');
  check(Array.isArray(scores.benchmarks) && twoComponents(scores.benchmarks.map(b => b.id)), 'changed index components');
  return scores.rows.map(r => {
    const m = r.benchmarks;
    check(m && twoComponents(Object.keys(m)) && rate(m.pathologybench) && rate(m.pharmabench), 'incomplete index row');
    // Each displayed value can differ from its underlying value by 0.05.
    check(Math.abs((m.pathologybench + m.pharmabench) / 2 - r.score) <= 0.100001, 'inconsistent index');
    return { model: r.name, score: r.score, metrics: { pathologybench: m.pathologybench, pharmabench: m.pharmabench } };
  });
}
