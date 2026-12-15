import { isDeepStrictEqual } from 'node:util';
import type { BoardPart, BoardStat, Leaderboard } from './types.ts';
import { jsonAfter, jsonAt } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const launch = 'https://www.deepprinciple.com/blog-assets/frontierexperiment/v20261207a/frontierexperiment-blog-3-09def452a900.js';
const feed = 'https://blog.deepprinciple.com/frontierexperiment-leaderboard/';
const stages = ['Design', 'Protocol planning', 'Interpretation'];
const families = ['Search', 'Fetch', 'Shell', 'Read', 'File changes', 'Other'];
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  records: { name: 'Records graded', unit: 'count' },
};
type Row = {
  id: string; label: string; harness: string; effort: string; effectiveEffort: string;
  planned: Record<string, number>; passes: Record<string, number>; scored: Record<string, number>;
  totalPasses: number; totalScored: number; scoredRecords: number; scorePercent: number; intervalPercent: [number, number];
};
type Arm = {
  id: string; name: string; effort: string; harness: string; stages: {
    scored: number; passes: number; passRate: number; meanScore: number;
    traceCount: number; calls: number; counts: number[]; output: number; outputCount: number;
  }[];
};
type Split = {
  model: string; group: string; domain?: string; subdomain?: string; n: number;
  passRate: number; passed: number; mean: number; lo: number; hi: number;
};
type Profile = {
  model: string; group: string; item: string; label: string; earned: number; n: number;
  max_points: number; mean_points: number; lo: number; hi: number; zero_n: number; partial_n: number; full_n: number;
  zero: number; partial: number; full: number; at80_n: number; at80: number;
};
type Cycle = {
  domains: Split[]; subdomains: Split[]; subdomainGroups: { id: string; shortLabel: string }[];
  profiles: Profile[];
};
type Results = {
  'opening-available.json': { recordCount: number; stageCount: number; bootstrap: { confidence: number }; rows: Row[] };
  'opening-results.json': { models: { id: string; agent: Record<string, { passes: number; scored: number; intervalPercent: [number, number] }> }[] };
};
for (const [i, name] of ['Overall', ...stages].entries()) {
  const k = i ? 'q' + i : 'all';
  if (i) {
    parts[k] = { name, group: 'Stage' };
    stats[k + 'Low'] = { name: name + ' lower 95% bound', unit: '%' };
    stats[k + 'High'] = { name: name + ' upper 95% bound', unit: '%' };
    stats[k + 'Cost'] = { name: name + ' estimated mean API cost per question', unit: 'usd', better: 'lower' };
    stats[k + 'Tokens'] = { name: name + ' mean normalized tokens per question', unit: 'tokens', better: 'lower' };
  }
  stats[k + 'Mean'] = { name: name + ' mean rubric score out of 10', unit: 'score', better: 'higher' };
  stats[k + 'Output'] = { name: name + ' total output tokens', unit: 'tokens' };
  for (const label of ['Graded', 'Passes', 'Traces', 'Calls', 'Runs with output', ...families.map(v => v + ' calls')]) {
    stats[k + label.replaceAll(' ', '')] = { name: name + ' ' + label.toLowerCase(), unit: 'count' };
  }
}

// Figure 3 supplies exact per-stage estimates. There is no need to average the panels.
function usage(svg: string, row: Row, key: string, axis: string) {
  const points = [...svg.matchAll(/<g data-model="[^"]+"[^>]*>/g)].map(match =>
    Object.fromEntries([...match[0].matchAll(/data-([\w-]+)="([^"]+)"/g)].map(m => [m[1], m[2]])));
  const [p, duplicate] = points.filter(p => p.model === row.label && p.effort === row.effort &&
    p.framework === row.harness && p.task === key && p['evaluation-type'] === 'agent');
  if (!p || duplicate || p['x-metric'] !== axis || p.metric !== 'pass_rate_percent' ||
      +p.scored !== row.scored[key] || +p.passes !== row.passes[key] || +p['cost-count'] !== 100 ||
      +p['token-count'] !== 100 || !(+p['x-value'] > 0)) throw new Error('Missing FrontierExperiment stage usage');
  return +p['x-value'];
}
const board: Leaderboard = {
  benchmark: 'frontierexperiment', url: feed, feed, harnesses: 'system', parts, stats,
  terms: 'Deep Principle publishes the scores and charts on the public leaderboard and the complementary usage summaries in its launch article.',
  headline: 'Agent pass rate on all 300 graded questions, requiring at least 8/10 and every critical check. Only complete runs qualify.',
  async fetch() {
    const html = await fetchText(feed);
    const charts = jsonAfter<Record<string, string>>(html, '<script id="leaderboard-embedded-assets" type="application/json">');
    const runs: Results['opening-available.json'] = JSON.parse(charts['assets/opening-available.json']);
    const main: Results['opening-results.json'] = JSON.parse(charts['assets/opening-results.json']);
    const cycle: Cycle = JSON.parse(charts['assets/figure-4/data.json']);
    // The article adds aggregate tool-call and output counts. Never carry those
    // across releases without verifying the scored records and intervals.
    const source = await fetchText(launch);
    const opening = jsonAt<Results>(source, source.indexOf('{"opening-results.json"'));
    if (!isDeepStrictEqual(runs, opening['opening-available.json']) || !isDeepStrictEqual(main, opening['opening-results.json']))
      throw new Error('FrontierExperiment public releases disagree');
    const trace = jsonAfter<{ arms: Arm[] }>(source, 'const traceExtensions = ');
    if (runs.stageCount !== 3 || runs.recordCount !== 100 || runs.bootstrap.confidence !== 0.95 ||
        !source.includes('"families":' + JSON.stringify(families)) ||
        !source.includes('A pass requires at least 8/10 and all critical checks') ||
        !source.includes('All graded questions for each model or agent')) throw new Error('Evaluation changed');
    // The chart's shared-record ranking covers only 56 records. Direct runs omit Q3.
    const complete = runs.rows.filter(r => r.totalScored === 300 && r.scoredRecords === 100 &&
      ['q1', 'q2', 'q3'].every(k => r.planned[k] === 100 && r.scored[k] === 100));
    if (!complete.length) throw new Error('No fully graded agent');
    return complete.map(row => {
      const id = [row.harness.toLowerCase().replaceAll(' ', '-'), row.id, row.effort].join('/');
      const [arm, duplicate] = trace.arms.filter(r => r.id === id);
      const model = main.models.find(m => m.id === row.id);
      if (!arm || duplicate || !model || arm.name !== row.label || arm.stages.length !== 4 ||
          arm.harness !== row.harness || arm.effort !== row.effort || arm.stages[0].passRate !== row.scorePercent) {
        throw new Error('Mismatched FrontierExperiment arm ' + id);
      }
      const metrics: Record<string, number> = { records: row.scoredRecords };
      arm.stages.forEach((stage, i) => {
        const k = i ? 'q' + i : 'all';
        if (stage.passes !== (i ? row.passes[k] : row.totalPasses) ||
            stage.scored !== (i ? row.scored[k] : row.totalScored) || Math.abs(stage.passRate - 100 * stage.passes / stage.scored) > 1e-8) {
          throw new Error('Mismatched stage results');
        }
        metrics[k + 'Mean'] = stage.meanScore;
        metrics[k + 'Graded'] = stage.scored;
        metrics[k + 'Passes'] = stage.passes;
        metrics[k + 'Traces'] = stage.traceCount;
        metrics[k + 'Runswithoutput'] = stage.outputCount;
        if (stage.outputCount) metrics[k + 'Output'] = stage.output;
        if (stage.traceCount) {
          if (stage.counts.length !== families.length || stage.calls !== stage.counts.reduce((a, b) => a + b, 0)) {
            throw new Error('Mismatched tool counts');
          }
          metrics[k + 'Calls'] = stage.calls;
          families.forEach((f, j) => { metrics[k + f.replaceAll(' ', '') + 'calls'] = stage.counts[j]; });
        }
        if (!i) return;
        const openingStage = model.agent[k];
        if (openingStage.passes !== stage.passes || openingStage.scored !== stage.scored) throw new Error('Opening figure mismatch');
        metrics[k] = stage.passRate;
        [metrics[k + 'Low'], metrics[k + 'High']] = openingStage.intervalPercent;
        const stem = 'assets/figure-3-' + 'abc'[i - 1];
        metrics[k + 'Cost'] = usage(charts[stem + '.svg'], row, k, 'avg_cost_usd_per_question');
        metrics[k + 'Tokens'] = usage(charts[stem + '-tokens.svg'], row, k, 'avg_total_tokens_per_question');
        const select = (r: { model: string; group: string }) => r.model === row.id && r.group === k.toUpperCase();
        const groups = [cycle.domains.filter(select), cycle.subdomains.filter(select)];
        const profiles = cycle.profiles.filter(select);
        if (groups[0].length !== 4 || groups[1].length !== 8 ||
            groups.some(group => group.reduce((a, b) => a + b.n, 0) !== 100) || profiles.length !== 5) {
          throw new Error('Changed stage splits');
        }
        for (const split of groups.flat()) {
          const name = split.domain ?? cycle.subdomainGroups.find(g => g.id === split.subdomain)?.shortLabel;
          if (!name || !split.n) throw new Error('Missing discipline');
          const key = k + '_' + (split.subdomain ?? name.replaceAll(' ', ''));
          const group = stages[i - 1] + (split.domain ? ' by discipline' : ' by subdomain');
          parts[key] = { name, group };
          metrics[key] = split.passRate;
          for (const [suffix, label, unit, value] of [
            ['N', 'graded', 'count', split.n], ['Passes', 'passes', 'count', split.passed],
            ['Mean', 'rubric mean', 'score', split.mean], ['Lo', 'rubric mean lower bound', 'score', split.lo],
            ['Hi', 'rubric mean upper bound', 'score', split.hi],
          ] as const) {
            stats[key + suffix] = { name: stages[i - 1] + ', ' + name + ', ' + label, unit };
            metrics[key + suffix] = value;
          }
        }
        for (const item of profiles) {
          const key = k + '_' + item.item;
          parts[key] = { name: item.label, group: stages[i - 1] + ' rubric credit' };
          if (item.n !== 100 || item.lo > item.earned || item.hi < item.earned ||
              item.zero_n + item.partial_n + item.full_n !== item.n)
            throw new Error('FrontierExperiment criterion coverage mismatch');
          metrics[key] = item.earned;
          for (const [suffix, label, unit, value] of [
            ['Max', 'maximum points', 'score', item.max_points], ['Mean', 'mean points', 'score', item.mean_points],
            ['Lo', 'lower credit bound', '%', item.lo], ['Hi', 'upper credit bound', '%', item.hi],
            ['ZeroN', 'no credit count', 'count', item.zero_n], ['PartialN', 'partial credit count', 'count', item.partial_n],
            ['FullN', 'full credit count', 'count', item.full_n], ['At80N', 'at least 80% credit count', 'count', item.at80_n],
            ['Zero', 'no credit', '%', item.zero], ['Partial', 'partial credit', '%', item.partial],
            ['Full', 'full credit', '%', item.full], ['At80', 'at least 80% credit', '%', item.at80],
          ] as const) {
            stats[key + suffix] = { name: stages[i - 1] + ', ' + item.label + ', ' + label, unit };
            metrics[key + suffix] = value;
          }
        }
      });
      if (!Object.values(metrics).every(Number.isFinite)) throw new Error('Incomplete FrontierExperiment metrics');
      const setting = row.effectiveEffort === row.effort ? row.effort : row.effectiveEffort + ' (' + row.effort + ' requested)';
      const [low, high] = row.intervalPercent;
      return { model: row.label, harness: row.harness, setting, score: row.scorePercent, low, high, metrics };
    });
  },
};
export default board;
