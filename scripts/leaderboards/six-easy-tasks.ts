import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

// Robocurve's public run index. The named cohort uses a common trial count across six tasks per system.
// Limit the parser to score metadata. Never fetch a run record, video or log.
const tasks = ['Bottle', 'Envelope', 'Padlock', 'Backpack', 'Container', 'Ziplock'];
const models = [
  ['codex-gpt-6.2-astra', 'GPT-6.2 Astra', 'Codex', 'ultrafast', 'Codex (GPT-6.2 Astra)', 6],
  ['claude-code-fable-5-2', 'Claude Fable 5.2', 'Claude Code', 'fast', 'Claude Code (Fable 5.2)', 6],
  ['codex-gpt-6.3-astra', 'GPT-6.3 Astra', 'Codex', 'fast', 'Codex (GPT-6.3 Astra)', 20],
  ['antigravity-gemini-helium-robotics', 'Gemini Helium', 'Antigravity', 'standard', 'Antigravity (Gemini Helium, Robotics plugin)', 20],
  ['claude-code-opus-5-6', 'Claude Opus 5.6', 'Claude Code', 'standard', 'Claude Code (Opus 5.6)', 20],
] as const;
type Run = {
  benchmark: string;
  model: string;
  task: string;
  leaderboard: string[];
  control: string;
  mode: string;
  effort: string;
  score: number;
  outcome: string;
  replacement: boolean;
  rerun: string | null;
  trial: number;
  cost: number | null;
  minutes: number;
  tokens: number | null;
  calls: number;
  date: string;
  usage: { input: number; cached_input: number; cache_write: number | null; output: number; thinking: number | null } | null;
  grading: string;
  termination: string;
  cost_is_estimate: boolean;
  policy_time_limit_s: number;
};
const origin = 'https://robocurve.org';
const ratio = (x: number, n: number) => Math.round((10000 * x) / n) / 100;
const board: Leaderboard = {
  benchmark: 'six-easy-tasks',
  url: 'https://robocurve.org/all-runs/?leaderboard=six-easy-tasks',
  feed: 'https://robocurve.org/all-runs/?leaderboard=six-easy-tasks',
  terms:
    'Robocurve allows reference use of its public index and excludes AI training. Only score and resource metadata enter these aggregates.',
  headline:
    'The score is the percentage of successful Six Easy Tasks trials. Each system attempts all six tasks equally often. Dates mark the last trial. Robocurve estimates Codex and Antigravity costs. Cost and token means require complete data for every trial.',
  parts: {
    Bottle: { name: 'Bottle', unit: '%', better: 'higher' },
    Envelope: { name: 'Envelope', unit: '%', better: 'higher' },
    Padlock: { name: 'Padlock', unit: '%', better: 'higher' },
    Backpack: { name: 'Backpack', unit: '%', better: 'higher' },
    Container: { name: 'Container', unit: '%', better: 'higher' },
    Ziplock: { name: 'Ziplock', unit: '%', better: 'higher' },
  },
  stats: {
    totalTokens: { name: 'Mean total tokens per trial', unit: 'tokens' },
    inputTokens: {
      name: 'Mean input tokens per trial',
      unit: 'tokens',
      note: 'The Codex input count includes cache reads. Claude Code and Antigravity report them separately.',
    },
    outputTokens: { name: 'Mean output tokens per trial', unit: 'tokens' },
    reasoningTokens: { name: 'Mean reasoning tokens per trial', unit: 'tokens' },
    cachedInputTokens: { name: 'Mean cached input tokens per trial', unit: 'tokens' },
    cacheWriteTokens: { name: 'Mean cache write tokens per trial', unit: 'tokens' },
    meanCost: { name: 'Mean cost per trial', unit: 'usd', better: 'lower' },
    estimatedCosts: { name: 'Trials with estimated costs', unit: 'count' },
    operatorStops: { name: 'Trials stopped by the operator', unit: 'count' },
    timeouts: { name: 'Trials that reached the time limit', unit: 'count' },
    humanGraded: { name: 'Trials graded by a person', unit: 'count' },
    agentReviewed: { name: 'Trials reviewed by an agent', unit: 'count' },
    usageMissing: { name: 'Trials without cost and usage data', unit: 'count' },
    policyLimit: { name: 'Time limit per trial', unit: 'seconds' },
    trialsSolved: { name: 'Trials solved', unit: 'count', better: 'higher' },
    trials: { name: 'Trials attempted', unit: 'count' },
    minutes: { name: 'Average trial duration', unit: 'minutes', better: 'lower' },
    calls: { name: 'Average calls per trial', unit: 'count' },
  },
  exactMetrics: [
    'totalTokens',
    'inputTokens',
    'outputTokens',
    'reasoningTokens',
    'cachedInputTokens',
    'cacheWriteTokens',
    'meanCost',
    'minutes',
    'calls',
  ],
  harnesses: 'system',
  async fetch() {
    const html = await fetchText(board.feed);
    const paths = [...html.matchAll(/<script\b[^>]*\bsrc="(\/assets\/runs\.[A-Za-z0-9_-]+\.js)"/g)];
    if (paths.length !== 1 || !text(html).includes('Six Easy Tasks') || !text(html).includes('Est. cost'))
      throw new Error('Review Robocurve index page');
    const js = await fetchText(origin + paths[0][1]);
    if (
      !js.includes('["model","Model"]') ||
      !js.includes('["leaderboard","Leaderboard"]') ||
      !js.includes('t.getAll(n).filter(Boolean)')
    )
      throw new Error('Changed Robocurve index filters');
    const index = [...js.matchAll(/"(\/all-runs\/runs\.([a-f0-9]{12})\.json)"/g)];
    if (index.length !== 1 || !js.includes('Est. cost') || !js.includes('Vt(e.cost,'))
      throw new Error('Review Robocurve run index or pricing labels');
    const raw = await fetchText(origin + index[0][1]);
    if (!createHash('sha256').update(raw).digest('hex').startsWith(index[0][2]))
      throw new Error('Robocurve content hash mismatch');
    const data: { models: Record<string, string>; runs: Run[] } = JSON.parse(raw);
    const runs = data.runs.filter(
      (r) => r.benchmark === 'six-easy-tasks-v1' || r.leaderboard?.includes('six-easy-tasks'),
    );
    if (
      runs.some(
        (r) =>
          r.benchmark !== 'six-easy-tasks-v1' ||
          !Array.isArray(r.leaderboard) ||
          r.leaderboard.length !== 1 ||
          r.leaderboard[0] !== 'six-easy-tasks' ||
          !models.some(([id]) => id === r.model),
      )
    )
      throw new Error('Review changed cohort');
    const rows: LeaderboardRow[] = [];
    for (const [id, model, harness, mode, label, minimum] of models) {
      if (data.models[id] !== label) throw new Error('Changed Robocurve model');
      const batch = runs.filter((r) => r.model === id);
      const n = batch.length / tasks.length;
      if (!Number.isInteger(n) || n < minimum) throw new Error('Incomplete Robocurve run set');
      const antigravity = harness === 'Antigravity';
      const opus = id === 'claude-code-opus-5-6';
      let missing = 0;
      const metrics: Record<string, number> = { trials: batch.length, trialsSolved: 0 };
      for (const task of tasks) {
        const family = batch.filter((r) => r.task === task);
        if (family.length !== n || new Set(family.map((r) => r.trial)).size !== n)
          throw new Error('Unbalanced or duplicate trial');
        for (const r of family) {
          if (
            !Number.isInteger(r.trial) ||
            r.trial < 1 ||
            r.trial > n ||
            r.mode !== mode ||
            r.effort !== 'high' ||
            r.control !== 'direct' ||
            r.replacement !== false ||
            r.rerun !== null ||
            !((r.score === 0 && r.outcome === 'zero') || (r.score === 1 && r.outcome === 'complete')) ||
            !Number.isFinite(r.minutes) ||
            r.minutes <= 0 ||
            !Number.isSafeInteger(r.calls) ||
            r.calls < 1
          )
            throw new Error('Review changed trial metadata');
        }
        const solved = family.reduce((s, r) => s + r.score, 0);
        metrics[task] = ratio(solved, n);
        metrics.trialsSolved += solved;
      }
      const avg = (k: 'minutes' | 'calls') => batch.reduce((s, r) => s + r[k], 0) / batch.length;
      metrics.minutes = avg('minutes');
      metrics.calls = avg('calls');
      const dates: number[] = [];
      for (const r of batch) {
        const u = r.usage;
        const estimated = harness === 'Codex' || antigravity;
        if (
          typeof r.date !== 'string' ||
          !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(r.date) ||
          !Number.isFinite(Date.parse(r.date)) ||
          new Date(r.date).toISOString().slice(0, 19) !== r.date.slice(0, 19) ||
          r.policy_time_limit_s !== 360 ||
          r.cost_is_estimate !== estimated ||
          !(antigravity ? ['Agent review', 'Autograded'] : ['Human-labeled', 'Autograded']).includes(r.grading) ||
          !['time_limit', 'operator', 'done'].includes(r.termination)
        ) throw new Error('Review Robocurve date, grading or pricing');
        dates.push(Date.parse(r.date));
        // Two scored Opus trials lack all billing fields. They still count toward task success.
        if (opus && r.usage === null && r.cost === null && r.tokens === null &&
          ((r.task === 'Bottle' && r.trial === 5) || (r.task === 'Padlock' && r.trial === 6))) {
          missing++;
          continue;
        }
        if (
          !u || r.cost === null || !Number.isFinite(r.cost) || r.cost <= 0 ||
          r.tokens === null || !Number.isSafeInteger(r.tokens) || r.tokens < 1 ||
          (antigravity ? u.cache_write !== null : u.cache_write === null) ||
          ![u.input, u.cached_input, u.output, u.cache_write ?? 0].every((n) => Number.isSafeInteger(n) && n >= 0) ||
          (u.thinking !== null && (!Number.isSafeInteger(u.thinking) || u.thinking < 0)) ||
          r.tokens !== u.input + u.output + (harness === 'Codex' ? 0 : u.cached_input + (u.cache_write ?? 0))
        ) throw new Error('Review Robocurve usage');
      }
      if (missing) {
        metrics.usageMissing = missing;
      } else {
        const usageMean = (k: keyof NonNullable<Run['usage']>) =>
          batch.reduce((s, r) => s + r.usage![k]!, 0) / batch.length;
        metrics.totalTokens = batch.reduce((s, r) => s + r.tokens!, 0) / batch.length;
        metrics.inputTokens = usageMean('input');
        metrics.outputTokens = usageMean('output');
        if (batch.every((r) => r.usage!.thinking !== null)) metrics.reasoningTokens = usageMean('thinking');
        metrics.cachedInputTokens = usageMean('cached_input');
        if (!antigravity) metrics.cacheWriteTokens = usageMean('cache_write');
        metrics.meanCost = batch.reduce((s, r) => s + r.cost!, 0) / batch.length;
      }
      if (antigravity) metrics.agentReviewed = batch.filter((r) => r.grading === 'Agent review').length;
      metrics.estimatedCosts = batch.filter((r) => r.cost_is_estimate).length;
      metrics.operatorStops = batch.filter((r) => r.termination === 'operator').length;
      metrics.timeouts = batch.filter((r) => r.termination === 'time_limit').length;
      metrics.humanGraded = batch.filter((r) => r.grading === 'Human-labeled').length;
      metrics.policyLimit = batch[0].policy_time_limit_s;
      rows.push({
        date: new Date(Math.max(...dates)).toISOString().slice(0, 10),
        link: board.url + '&model=' + encodeURIComponent(id),
        trials: batch.length,
        model,
        harness,
        setting: (antigravity ? 'Robotics plugin, ' : '') + mode + ', high reasoning, ' + n + ' trials per task',
        score: ratio(metrics.trialsSolved, batch.length),
        metrics,
        ...(missing ? {} : { cost: Number(metrics.meanCost.toPrecision(4)), tokens: Math.round(metrics.outputTokens) }),
      });
    }
    return rows;
  },
};
export default board;
