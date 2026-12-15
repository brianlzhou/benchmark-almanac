// Flutter's public snapshot reports exact rates for each versioned agent and effort.
// Use only aggregate metrics. The HTML adds whole-suite cost and token figures.
import type { BoardPart, BoardStat, Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter, tables, text } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { checkFlutterBaseline, flutterSpread } from '../lib/boards/flutter-release.ts';

const suite = 'flutterbench-baseline; adaptive-material-cupertino v1, add-genkit-cloud-run-endpoint v1, add-local-storage v1, add-localization v1, ' +
  'add-routing-and-deep-links v1, add-unit-widget-integration-tests v1, add-web-support v1, app-with-rest-api v1, ' +
  'firebase-authentication v1, firebase-storage v1, greenfield-fitness-app v1, ' +
  'manage-state-with-provider v1, overflow-bug v1/v2, secure-token-storage v1';
const feed = 'https://flutter.dev/flutterbench';
const method = feed + '/methodology';
const stats: Record<string, BoardStat> = {
  pass5: { name: 'Pass^5', unit: '%', better: 'higher', note: 'Tasks passed on all five trials.' },
  passAt5Count: { name: 'Tasks passed at least once', unit: 'count', better: 'higher' },
  pass5Count: { name: 'Tasks passed five times', unit: 'count', better: 'higher' },
  avgScore: { name: 'Average result score', unit: '%', better: 'higher', note: '65% outcome and 35% quality.' },
  scoreSd: { name: 'Result score standard deviation', unit: '%' },
  scoreCi95: { name: 'Result score 95% confidence interval half-width', unit: '%' },
  avgOutcome: { name: 'Average outcome', unit: '%', better: 'higher' },
  avgQuality: { name: 'Average quality', unit: '%', better: 'higher' },
  avgTokens: { name: 'Input and output tokens per task', unit: 'tokens', better: 'lower' },
  totalTokens: { name: 'Average total tokens for one suite run', unit: 'tokens', better: 'lower' },
  totalCost: { name: 'Average total cost for one suite run', unit: 'usd', better: 'lower' },
};
type Task = {
  id: string; version: string; category: string;
  metrics: {
    resultScore: number; outcome: number; quality: number; passedTrialCount: number; passedAnyTrial: boolean;
    passedAllTrials: boolean; meanTokens: number; meanCost: number; trialCount: number; keptTrialCount: number;
    excludedFromTaskAverage: boolean;
  };
};
type Run = {
  agent: string; model: string; reasoningEffort: string; variant: string; completedAt: string;
  metrics: {
    totalTasks: number; passedTaskCount: number; passAtKTaskCount: number; passRate: number; passAtKRate: number;
    avgScore: number; scoreSd: number; scoreCi95?: number; avgOutcome: number; avgQuality: number; avgTokens: number; avgCost: number;
  };
  tasks: Task[];
};
type Results = {
  schemaVersion: string;
  snapshot: {
    id: string; status: string; trialsPerTask: number;
    environment: { flutterVersion: string; dartVersion: string; suiteVersion: string };
    scoring: { outcomeWeight: number; qualityWeight: number; passThreshold: number };
  };
  runs: Run[];
};
const pct = (v: number) => {
  if (!Number.isFinite(v) || v < 0 || v > 1) throw new Error('Bad Flutter Bench fraction');
  return Number((v * 100).toFixed(8));
};
const board: Leaderboard = {
  benchmark: 'flutter-bench', url: feed + '#leaderboard', feed, harnesses: 'system',
  terms: 'The Flutter team publishes aggregate run and task metrics with its public leaderboard.',
  headline: 'Pass@5 is the share of 14 tasks with a perfect outcome in at least one of five trials. Infrastructure errors count as failures.',
  stats,
  async fetch() {
    const html = await fetchText(feed);
    const marker = '<!--@flutterbench_interactive data<{"rawResultsJson":';
    if (html.split(marker).length !== 2) throw new Error('Ambiguous Flutter Bench snapshot');
    const { schemaVersion, snapshot, runs } = jsonAfter<Results>(html, marker);
    const { scoring, trialsPerTask } = snapshot;
    const [ranking, duplicate] = tables(html).filter(t => t[0]?.[1]?.text.startsWith('Pass@K (%)'));
    if (!ranking || duplicate || !ranking[0][2].text.startsWith('Pass^K (%)') ||
        !ranking[0][4].text.startsWith('Avg Total Tokens') || !ranking[0][5].text.startsWith('Avg Total Cost') ||
        ranking.length !== runs.length + 1 || runs.length !== 22 || schemaVersion !== '1' ||
        snapshot.id !== 'flutterbench-baseline-2026-12-11' ||
        snapshot.environment?.suiteVersion !== suite || snapshot.environment.flutterVersion !== '3.50.0-0.1.pre' ||
        snapshot.environment.dartVersion !== '3.14.0-315.1.beta' ||
        snapshot.status !== 'complete' || trialsPerTask !== 5 || scoring.passThreshold !== 1 ||
        scoring.outcomeWeight !== 0.65 || scoring.qualityWeight !== 0.35)
      throw new Error('Check Flutter Bench release and ranking');
    const protocol = text(await fetchText(method));
    if (!protocol.includes('A trial that hits an infrastructure error never counts as a pass.') ||
        !protocol.includes('Default leaderboard sort, with ties broken by Pass^K.'))
      throw new Error('Check Flutter Bench methodology');
    const parts: Record<string, BoardPart> = {};
    const labels: Record<string, BoardStat> = { ...stats };
    const baseline = new Set(runs[0].tasks.map(t => t.id));
    const rows = ranking.slice(1).map(cells => {
      const label = cells[0].html;
      const agent = label.match(/class="agent-name">([^<]+)</)?.[1];
      const name = label.match(/class="model-name">([^<]+)</)?.[1];
      const effort = label.match(/class="reasoning-effort"[^>]*>([^<]+)</)?.[1];
      const [r, extra] = runs.filter(x => x.agent === agent && x.model === name && x.reasoningEffort === effort);
      if (!r || extra || !effort || !name || !agent || r.variant !== 'baseline' ||
          !/^\d{4}-\d\d-\d\dT/.test(r.completedAt)) throw new Error('Unrecognized Flutter Bench run');
      const m = r.metrics;
      const spread = flutterSpread(snapshot.id, ranking[0][3].text, m);
      const score = pct(m.passAtKRate);
      const full = pct(m.passRate);
      const totalTokens = Number(cells[4].text.replaceAll(',', ''));
      const totalCost = Number(cells[5].text.replace(/^\$/, ''));
      const displayed = cells.slice(1, 4).flatMap(c => [...c.text.matchAll(/(\d+(?:\.\d+)?)%/g)].map(x => +x[1]));
      if (!Number.isFinite(totalCost) || !Number.isFinite(totalTokens) || displayed.length !== 4 || [score, full, pct(m.avgScore), pct(spread)].some((v, j) => Math.abs(v - displayed[j]) > 0.050001) ||
          Math.abs(totalCost - m.avgCost * 14) > 0.006 || Math.abs(totalTokens - m.avgTokens * 14) > 7 ||
          !Number.isFinite(m.avgCost) || m.avgCost < 0) throw new Error('Flutter Bench aggregate mismatch');
      const metrics: Record<string, number> = {
        pass5: full, passAt5Count: m.passAtKTaskCount, pass5Count: m.passedTaskCount,
        avgScore: pct(m.avgScore), scoreSd: pct(m.scoreSd), avgOutcome: pct(m.avgOutcome), avgQuality: pct(m.avgQuality),
        avgTokens: m.avgTokens, totalTokens, totalCost,
      };
      if (m.scoreCi95 !== undefined) metrics.scoreCi95 = pct(m.scoreCi95);
      const tasks = new Set(r.tasks.map(t => t.id));
      if (m.totalTasks !== 14 || r.tasks.length !== 14 || tasks.size !== 14 ||
          r.tasks.filter(t => t.metrics.passedAnyTrial).length !== m.passAtKTaskCount ||
          r.tasks.filter(t => t.metrics.passedAllTrials).length !== m.passedTaskCount ||
          Math.abs(score - 100 * m.passAtKTaskCount / 14) > 0.005 ||
          Math.abs(full - 100 * m.passedTaskCount / 14) > 0.005) throw new Error('Incomplete Flutter Bench suite');
      for (const { id, category, version, metrics: t } of r.tasks) {
        if (!baseline.has(id) || category !== (id === 'greenfield-fitness-app' ? 'long_horizon' : 'short_horizon') || !/^[a-z][a-z0-9-]+$/.test(id) ||
            !(version === 'v1' || (version === 'v2' && id === 'overflow-bug')) ||
            !Number.isInteger(t.keptTrialCount) || t.trialCount !== trialsPerTask ||
            !(t.keptTrialCount > 0 && t.keptTrialCount <= trialsPerTask) || t.excludedFromTaskAverage !== false ||
            !Number.isInteger(t.passedTrialCount) || t.passedTrialCount > t.keptTrialCount ||
            t.passedAnyTrial !== (t.passedTrialCount > 0) || t.passedAllTrials !== (t.passedTrialCount === trialsPerTask))
          throw new Error('Invalid Flutter Bench task group');
        const key = id + '-' + version;
        const title = id + ' ' + version;
        parts[key] = { name: title, group: category === 'long_horizon' ? 'Long horizon' : 'Short horizon', note: 'Pass@5 on this task.' };
        metrics[key] = t.passedAnyTrial ? 100 : 0;
        for (const [suffix, label, value, unit, better] of [
          ['result', 'result', pct(t.resultScore), '%', 'higher'],
          ['outcome', 'outcome', pct(t.outcome), '%', 'higher'],
          ['quality', 'quality', pct(t.quality), '%', 'higher'],
          ['passed', 'trials passed', t.passedTrialCount, 'count', 'higher'],
          ['kept', 'trials in the average', t.keptTrialCount, 'count', undefined],
          ['cost', 'mean cost', t.meanCost, 'usd', 'lower'],
          ['tokens', 'mean tokens', t.meanTokens, 'tokens', 'lower'],
        ] as const) {
          const k = key + '-' + suffix;
          labels[k] = { name: title + ' ' + label, unit, better };
          metrics[k] = value;
        }
      }
      if (!Object.values(metrics).every(v => Number.isFinite(v) && v >= 0)) throw new Error('Invalid Flutter Bench metric');
      return { model: guardFrontierSnapshot(name), harness: agent, setting: effort, trials: trialsPerTask,
        date: r.completedAt.slice(0, 10), score, cost: m.avgCost, metrics };
    });
    checkFlutterBaseline(snapshot.id, rows);
    board.parts = parts;
    board.stats = labels;
    return checkedRows(rows, 22, 'Flutter Bench');
  },
};
export default board;
