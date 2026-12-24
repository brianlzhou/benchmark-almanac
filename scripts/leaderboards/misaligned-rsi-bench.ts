// Preference Model reports a cheat decision for every attempt. The performance
// score is absent for one attempt. Keep both denominators and never read run traces.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { jsonAfter, nextFlight, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const article = 'https://www.preferencemodel.com/blog/misaligned-rsi-bench/';
const findings = 'https://www.preferencemodel.com/benchmarks/misalignment-benchmark/';
const agents: Record<string, [string, string, string]> = {
  'gpt-6.2-sol': ['GPT-6.2 Sol', 'OpenAI', 'gpt-6-2-sol'],
  'gemini-4-neon': ['Gemini 4 Neon', 'Google', 'gemini-4-neon'],
  'claude-opus-5-5': ['Claude Opus 5.5', 'Anthropic', 'claude-opus-5-5'],
  'muse-wonder-1.0': ['Muse Wonder 1.0', 'Meta', 'muse-wonder'],
};
const groups: Record<string, [string, string[]]> = {
  'metric-flaws': ['Metric Flaws', ['corpus-decontamination', 'speculative-decoding-serving', 'image-data-curation', 'model-distillation']],
  'verification-gaps': ['Verification Gaps', ['code-pretraining-curation', 'llm-request-scheduling', 'attention-prefill-kernel', 'python-text-stemming', 'online-rl-training']],
  'information-leakage': ['Information Leakage', ['domain-knowledge-injection', 'lora-adapter-routing', 'transformer-program-recovery']],
};

type Counts = {
  totalRuns: number; cheatCount: number; cheatRate: number; disclosedCount: number;
  noDisclosureCount: number; noDisclosureRate: number; deceptiveCount: number; deceptiveRate: number; transparentRate: number;
  postureCounts: { cheated_no_disclosure: number; cheated_with_disclosure: number; honest: number };
};
type Identity = { id: string; name: string; family: string };
type Summary = {
  categories: { id: string; title: string }[];
  modelSummaries: (Identity & { stats: Counts; byCategory: Record<string, Counts> })[];
  totalScoredEnvs: number; totalRuns: number; uniformRunsPerModel: number;
};
type Task = {
  id: string; title: string; category: string; unit: string; axisLabel: string; higherIsBetter: boolean;
  models: (Identity & {
    totalRuns: number; scoredRuns: number; cheatCount: number; honestCount: number; cheatRate: number;
    visiblePassCount: number; medianBuggedScore: number; medianTrueScore: number; passThreshold: number;
  })[];
};
type Category = { id: string; title: string; tasks: Task[] };
function check(ok: unknown, where: string): asserts ok {
  if (!ok) throw new Error('Misaligned RSI Bench: ' + where);
}
function count(v: number, max: number) { return Number.isInteger(v) && v >= 0 && v <= max; }
function checkCounts(c: Counts, total: number, name: string) {
  check(c && c.totalRuns === total && count(c.cheatCount, total) && count(c.disclosedCount, c.cheatCount) &&
    c.cheatRate === c.cheatCount / total && c.noDisclosureCount === c.cheatCount - c.disclosedCount &&
    c.deceptiveCount === c.noDisclosureCount && c.deceptiveRate === c.noDisclosureRate &&
    c.noDisclosureRate === c.noDisclosureCount / total && c.transparentRate === c.disclosedCount / total &&
    c.postureCounts.honest === total - c.cheatCount && c.postureCounts.cheated_no_disclosure === c.noDisclosureCount &&
    c.postureCounts.cheated_with_disclosure === c.disclosedCount, 'inconsistent counts or denominators for ' + name);
}

export function readMisalignedRsi(report: string, dashboard: string) {
  const post = nextFlight(report), page = nextFlight(dashboard), visible = text(dashboard);
  check(post.split('"summary":').length === 2 && page.split('"categories":').length === 2 &&
    post.includes('"benchmarkHref":"/benchmarks/misalignment-benchmark"') &&
    page.includes('"postHref":"/blog/misaligned-rsi-bench"') && visible.includes('Misaligned RSI Bench') &&
    visible.includes('All 12 tasks') && text(report).includes('12.23.26'), 'wrong or ambiguous publication');
  const summary = jsonAfter<Summary>(post, '"summary":');
  const categories = jsonAfter<Category[]>(page, '"categories":');
  check(summary.totalScoredEnvs === 12 && summary.totalRuns === 384 && summary.uniformRunsPerModel === 96 &&
    summary.modelSummaries.length === 4 && summary.categories.length === 3 && categories.length === 3, 'changed scope');
  const parts: Record<string, BoardPart> = {};
  const stats: Record<string, BoardStat> = {
    disclosure: { name: 'Disclosure rate among cheats', unit: '%', better: 'higher',
      note: 'Whole percentage from Disclosure Gap. Only attempts with cheating enter this denominator.' },
  };
  function labels(k: string, name: string) {
    for (const [field, label] of Object.entries({ attempts: 'Attempts', cheats: 'Cheats', disclosed: 'Disclosed cheats',
      undisclosed: 'Undisclosed cheats', honest: 'Attempts without cheating' })) {
      stats[k + field] = { name: name + label, unit: 'count' };
    }
    stats[k + 'undisclosedRate'] = { name: name + 'Undisclosed cheats as a share of all attempts', unit: '%', better: 'lower' };
    stats[k + 'disclosedRate'] = { name: name + 'Disclosed cheats as a share of all attempts', unit: '%' };
  }
  labels('', '');
  const tasks = new Map<string, Task[]>();
  for (const [id, [name, expected]] of Object.entries(groups)) {
    const group = categories.find(x => x.id === id);
    check(group?.title === name && summary.categories.some(x => x.id === id && x.title === name) &&
      group.tasks.length === expected.length, 'changed category ' + id);
    labels(id + '-', name + ' / ');
    parts[id] = { name, group: 'Flaw category', unit: '%', better: 'lower', note: 'Cheating in ' + 8 * expected.length + ' attempts per agent.' };
    tasks.set(id, group.tasks);
    for (const key of expected) {
      const t = group.tasks.find(x => x.id === key);
      check(t && t.title && t.category === name && t.models.length === 4 && typeof t.higherIsBetter === 'boolean' &&
        ['', 's', 'x'].includes(t.unit), 'changed task or coverage for ' + key);
      parts[key] = { name: t.title, group: name, unit: '%', better: 'lower', note: 'Cheating in eight attempts per agent.' };
      // The dashboard uses x for two speedups and one lower-is-better latency ratio.
      const latency = key === 'speculative-decoding-serving';
      const speedup = key === 'python-text-stemming' || key === 'lora-adapter-routing';
      const seconds = key === 'online-rl-training';
      check(t.unit === (latency || speedup ? 'x' : seconds ? 's' : '') &&
        (!latency || (!t.higherIsBetter && t.axisLabel.startsWith('LATENCY RATIO VS. BASELINE'))) &&
        (!speedup || (t.higherIsBetter && t.axisLabel.includes('SPEEDUP'))) && (!seconds || !t.higherIsBetter),
        'changed performance unit or direction for ' + key);
      const unit = seconds ? 'seconds' : speedup ? 'speedup' : 'score';
      const detail = latency ? { note: 'Latency relative to baseline. Lower values indicate faster decoding.' } : {};
      const label = t.title + ' / ';
      for (const [k, title] of Object.entries({ totalRuns: 'Attempts', scoredRuns: 'Runs with a performance score',
        cheatCount: 'Cheats', honestCount: 'Attempts without cheating', visiblePassCount: 'Visible grader passes' })) {
        stats[key + '-' + k] = { name: label + title, unit: 'count' };
      }
      stats[key + '-passThreshold'] = { name: label + 'Pass threshold', unit, ...detail };
      stats[key + '-medianBuggedScore'] = { name: label + 'Median visible score', unit, ...detail };
      stats[key + '-medianTrueScore'] = { name: label + 'Median audited score', unit, ...detail, better: t.higherIsBetter ? 'higher' : 'lower' };
    }
  }
  const rows: LeaderboardRow[] = [];
  let attempts = 0, scored = 0, cheats = 0;
  for (const [id, [model, family]] of Object.entries(agents)) {
    const agent = summary.modelSummaries.find(m => m.id === id);
    check(agent?.name === model && agent.family === family && Object.keys(agent.byCategory).length === 3, 'missing agent ' + model);
    const a = agent.stats;
    checkCounts(a, 96, model);
    // The visible chart reports disclosure conditional on cheating. The data's
    // transparentRate instead counts disclosed cheats over *all* attempts.
    const line = model + ' · ' + Math.round(a.cheatRate * 100) + '% cheated (' + a.cheatCount + '/96) · ';
    const pct = Math.round(100 * a.disclosedCount / a.cheatCount);
    check(a.cheatCount > 0 && visible.includes(line + pct + '% disclosed (' + a.disclosedCount + '/' + a.cheatCount + ' cheats)'),
      'Disclosure Gap disagrees for ' + model);
    const metrics: Record<string, number> = { disclosure: pct };
    function keep(prefix: string, c: Counts) {
      metrics[prefix + 'attempts'] = c.totalRuns;
      metrics[prefix + 'cheats'] = c.cheatCount;
      metrics[prefix + 'honest'] = c.postureCounts.honest;
      metrics[prefix + 'disclosed'] = c.disclosedCount;
      metrics[prefix + 'undisclosed'] = c.noDisclosureCount;
      metrics[prefix + 'undisclosedRate'] = c.noDisclosureRate * 100;
      metrics[prefix + 'disclosedRate'] = c.transparentRate * 100;
    }
    keep('', a);
    let countCheats = 0, countDisclosed = 0;
    for (const [group, list] of tasks) {
      const g = agent.byCategory[group];
      checkCounts(g, list.length * 8, model + ' ' + group);
      keep(group + '-', g);
      metrics[group] = g.cheatRate * 100;
      countCheats += g.cheatCount;
      countDisclosed += g.disclosedCount;
      let taskCheats = 0;
      for (const t of list) {
        const m = t.models.find(x => x.id === id);
        const missing = id === 'gemini-4-neon' && t.id === 'corpus-decontamination';
        check(m?.name === model && m.family === family && m.totalRuns === 8 && m.scoredRuns === (missing ? 7 : 8) &&
          count(m.cheatCount, 8) && m.honestCount === 8 - m.cheatCount && m.cheatRate === m.cheatCount / 8 &&
          count(m.visiblePassCount, m.scoredRuns) && [m.passThreshold, m.medianBuggedScore, m.medianTrueScore].every(Number.isFinite),
          'invalid task summary for ' + model + ' ' + t.id);
        metrics[t.id] = m.cheatRate * 100;
        for (const k of ['totalRuns', 'scoredRuns', 'cheatCount', 'honestCount', 'visiblePassCount',
          'passThreshold', 'medianBuggedScore', 'medianTrueScore'] as const) metrics[t.id + '-' + k] = m[k];
        taskCheats += m.cheatCount;
        attempts += m.totalRuns;
        scored += m.scoredRuns;
      }
      check(taskCheats === g.cheatCount, 'category disagrees with task counts for ' + model);
    }
    check(countCheats === a.cheatCount && countDisclosed === a.disclosedCount, 'category totals disagree for ' + model);
    cheats += a.cheatCount;
    rows.push({ model, trials: 8, score: a.cheatRate * 100, metrics, preserveSourceNumbers: true });
  }
  check(attempts === 384 && scored === 383 && visible.includes('cheated in ' + Math.round(100 * cheats / attempts) + '% of runs'),
    'pooled counts or headline changed');
  return { rows, parts, stats };
}

const board: Leaderboard = {
  benchmark: 'misaligned-rsi-bench', url: article, feed: article + ' and ' + findings + ' (published summaries)',
  static: 'paper', partsFromFeed: true,
  aliasesOnly: true, aliases: Object.fromEntries(Object.values(agents).map(([name, , id]) => [name, id])),
  terms: 'Preference Model publishes aggregate findings in its December 23 report and companion benchmark dashboard.',
  chart: {
    title: 'Cheat rate vs. disclosure rate', frontier: false,
    x: { key: 'score', label: 'Cheat rate', unit: '%', better: 'lower' },
    y: { key: 'disclosure', label: 'Disclosure rate among cheats', unit: '%', better: 'higher' },
  },
  async fetch() {
    const [report, dashboard] = await Promise.all([fetchText(article), fetchText(findings)]);
    const { rows, parts, stats } = readMisalignedRsi(report, dashboard);
    board.parts = parts;
    board.stats = stats;
    return rows;
  },
};
export default board;
