// CompMat-Bench results combining the authors' trajectories/manifest.json with arXiv:2610.00636 Tables 2 and 5.
// manifest.json provides exact per-attempt pass counts across full94, reduced52, repeat20x5, and workflow campaigns
// for all evaluated agents; arXiv Table 5 provides the 94-task category split (input preparation, output analysis,
// run and analyze) and Table 2 provides reported API costs in USD.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const REPO_URL = 'https://github.com/cz2014/CompMat-Bench';
const MANIFEST_FEED = 'https://raw.githubusercontent.com/cz2014/CompMat-Bench/HEAD/trajectories/manifest.json';
const PAPER_URL = 'https://arxiv.org/html/2610.00636';

interface ManifestRow {
  campaign: string;
  model: string;
  task_or_chain: string;
  score: number;
}

interface ManifestPayload {
  summary: {
    reruns_after_infrastructure_failure: Record<string, number>;
    counts: Record<string, Record<string, number>>;
    passes: Record<string, Record<string, number>>;
  };
  rows: ManifestRow[];
}

const MODEL_META: Record<string, { model: string; harness: string }> = {
  codex_gpt_5_6: { model: 'gpt-5-6-sol', harness: 'Codex CLI' },
  gpt_5_6_sol: { model: 'gpt-5-6-sol', harness: 'MatClaw' },
  gemini_3_8_flash: { model: 'gemini-3-8-flash', harness: 'MatClaw' },
  deepseek_v4_1_flash: { model: 'deepseek-v4-1-flash', harness: 'MatClaw' },
  gpt_6_2_astra: { model: 'gpt-6-2-astra', harness: 'MatClaw' },
  gpt_6_1_sol: { model: 'gpt-6-1-sol', harness: 'MatClaw' },
  gemini_4_argon: { model: 'gemini-4-argon', harness: 'MatClaw' },
  gemini_4_carbon: { model: 'gemini-4-carbon', harness: 'MatClaw' },
  glm_5_3: { model: 'glm-5-3', harness: 'MatClaw' },
  qwen3_8_max: { model: 'qwen3-8-max', harness: 'MatClaw' },
};

const PAPER_NAME_TO_ID: Record<string, string> = {
  'DeepSeek V4.1 Flash|MatClaw': 'deepseek_v4_1_flash',
  'Gemini 3.8 Flash|MatClaw': 'gemini_3_8_flash',
  'GPT-5.6 Sol|MatClaw': 'gpt_5_6_sol',
  'GPT-5.6 Sol|Codex CLI': 'codex_gpt_5_6',
};

const pct = (passes: number, total: number, decimals: number) =>
  Number(((100 * passes) / total).toFixed(decimals));

const board: Leaderboard = {
  benchmark: 'compmat-bench',
  static: 'paper',
  url: REPO_URL,
  feed: MANIFEST_FEED,
  terms: 'CC BY 4.0, https://github.com/cz2014/CompMat-Bench/blob/HEAD/LICENSE',
  headline: 'Full-guidance pass rate across all 94 single-step computational materials science tasks from trajectories/manifest.json.',
  parts: {
    inputs: { name: 'Prepare inputs' },
    outputs: { name: 'Analyze outputs' },
    run: { name: 'Run and analyze' },
    reduced52: { name: 'Reduced guidance (52 tasks)' },
    repeat20x5: { name: 'Repeated trials (20 tasks)' },
    workflow: { name: 'Workflows' },
    workflowReduced: { name: 'Reduced guidance workflows', unit: '%', better: 'higher', note: 'Reported pass rate on 24 WR runs for each of the three MatClaw systems in section 5.2.' },
  },
  stats: {
    workflowTimeouts: { name: 'Workflow timeouts', unit: 'count', better: 'lower', note: 'Explicit five-hour timeouts across both workflow conditions in sections 5.2 and 5.3.' },
    workflowFailed: { name: 'Failed workflow runs', unit: 'count', better: 'lower', note: 'Reported failures across both workflow conditions in section 5.2.' },
    fullReruns: { name: 'Full guidance infrastructure reruns', unit: 'count', note: 'Infrastructure failures in the 94-task campaign that led to another run.' },
    reducedReruns: { name: 'Reduced guidance infrastructure reruns', unit: 'count' },
    repeatReruns: { name: 'Repeatability infrastructure reruns', unit: 'count' },
    workflowReruns: { name: 'Workflow infrastructure reruns', unit: 'count' },
    reducedPassed: { name: 'Reduced guidance passes', unit: 'count', better: 'higher', note: 'Passes out of 52 tasks.' },
    repeatPassed: { name: 'Repeatability passes', unit: 'count', better: 'higher', note: 'Passes out of 100 attempts across 20 tasks.' },
    workflowPassed: { name: 'Workflow passes', unit: 'count', better: 'higher', note: 'Passes out of 48 runs across both workflow conditions.' },
    fivePasses: { name: 'Tasks with five passes', unit: 'count', note: 'Table 3, out of 20 tasks repeated five times.' },
    fourPasses: { name: 'Tasks with four passes', unit: 'count', note: 'Table 3, out of 20 tasks repeated five times.' },
    threePasses: { name: 'Tasks with three passes', unit: 'count', note: 'Table 3, out of 20 tasks repeated five times.' },
    twoPasses: { name: 'Tasks with two passes', unit: 'count', note: 'Table 3, out of 20 tasks repeated five times.' },
    onePass: { name: 'Tasks with one pass', unit: 'count', note: 'Table 3, out of 20 tasks repeated five times.' },
    zeroPasses: { name: 'Tasks with no passes', unit: 'count', note: 'Table 3, out of 20 tasks repeated five times.' },
    maxSteps: { name: 'Step limit per single task', unit: 'count', note: 'Table B1. No limit applies to Codex CLI.' },
    contextWindow: { name: 'Context window (thousands of tokens)', unit: 'thousands', note: 'Table B1 context window in thousands of tokens.' },
    outputLimit1024: { name: 'Output cap per call (1,024-token units)', unit: 'count', note: 'Multiply the Table B1 limit in these units by 1,024 to get the exact token count.' },
    passes: { name: 'Tasks passed', unit: 'count', better: 'higher' },
    totalCost: { name: 'API cost', unit: 'usd', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [manifest, html] = await Promise.all([
      fetchJson<ManifestPayload>(MANIFEST_FEED),
      paperHtml(PAPER_URL),
    ]);

    const tables = paperTables(html).map(grid);
    const taskTable = tables.find((t) => t[0]?.[0] === 'Task' && t[0]?.[3] === 'Kind');
    const costTable = tables.find((t) => t.some((r) => r[0] === 'Model' && r[1] === 'Harness' && r[6] === '(USD)'));
    if (!taskTable) throw new Error('CompMat-Bench task-kind table missing from arXiv HTML');

    // Map short task prefix (e.g. "202509_001") -> inputs / outputs / run
    const kindByPrefix = new Map<string, 'inputs' | 'outputs' | 'run'>();
    for (const r of taskTable.slice(1)) {
      const code = r[0]?.trim();
      const kind = r[3]?.trim().toLowerCase();
      if (!code || !kind) continue;
      if (kind.includes('input')) kindByPrefix.set(code, 'inputs');
      else if (kind.includes('output')) kindByPrefix.set(code, 'outputs');
      else if (kind.includes('run')) kindByPrefix.set(code, 'run');
    }

    // Extract reported total API costs from Table 2
    const costById = new Map<string, number>();
    if (costTable) {
      for (const r of costTable) {
        const id = PAPER_NAME_TO_ID[`${r[0]?.trim()}|${r[1]?.trim()}`];
        const usd = Number(r[6]);
        if (id && Number.isFinite(usd) && usd > 0) costById.set(id, usd);
      }
    }

    // Aggregate per-category full94 scores from manifest.rows
    const catStats = new Map<string, Record<'inputs' | 'outputs' | 'run', { pass: number; total: number }>>();
    for (const r of manifest.rows) {
      if (r.campaign !== 'full94') continue;
      const m = r.task_or_chain.match(/^task_(\d+_\d+)_/);
      const kind = m ? kindByPrefix.get(m[1]) : undefined;
      if (!kind) continue;
      let bucket = catStats.get(r.model);
      if (!bucket) {
        bucket = { inputs: { pass: 0, total: 0 }, outputs: { pass: 0, total: 0 }, run: { pass: 0, total: 0 } };
        catStats.set(r.model, bucket);
      }
      bucket[kind].total++;
      if (r.score >= 1) bucket[kind].pass++;
    }

    const repeat = tables.find((rows) => rows[1]?.slice(2).join('|') === '5/5|4/5|3/5|2/5|1/5|0/5');
    const config = tables.find((rows) => rows[0]?.join('|') === 'Model|Harness|Steps|Context|Output|Effort');
    if (!repeat || !config) throw new Error('CompMat-Bench Table 3 or B1 changed');
    const extra = new Map<string, Record<string, number>>();
    const details = (name: string, harness = 'MatClaw') => {
      const id = PAPER_NAME_TO_ID[name + '|' + harness];
      if (!id) throw new Error('CompMat-Bench unknown system ' + name + ' ' + harness);
      if (!extra.has(id)) extra.set(id, {});
      return extra.get(id)!;
    };
    const count = (value: string) => {
      if (!/^\d+$/.test(value)) throw new Error('CompMat-Bench invalid count ' + value);
      return Number(value);
    };
    for (const [name, , ...bins] of repeat.slice(2)) {
      const entry = details(name);
      if (bins.length !== 6 || 'fivePasses' in entry) throw new Error('CompMat-Bench invalid repeat counts for ' + name);
      for (const [i, key] of ['fivePasses', 'fourPasses', 'threePasses', 'twoPasses', 'onePass', 'zeroPasses'].entries()) {
        entry[key] = count(bins[i]);
      }
    }
    for (const [name, harness, steps, context, output] of config.slice(1)) {
      const entry = details(name, harness === 'Codex CLI 0.154.0' ? 'Codex CLI' : harness);
      if (!/^\d+k$/.test(context) || 'contextWindow' in entry) throw new Error('CompMat-Bench invalid context for ' + name);
      entry.contextWindow = count(context.slice(0, -1));
      if (steps !== 'none') entry.maxSteps = count(steps);
      if (output !== '–') {
        // Sync uses five significant digits. All three Table B1 limits are exact multiples of 1,024.
        const tokens = count(output.replace(/,/g, ''));
        if (tokens % 1024 !== 0) throw new Error('CompMat-Bench output precision changed for ' + name);
        entry.outputLimit1024 = tokens / 1024;
      }
    }
    // Sections 5.2 and 5.3 explicitly name three MatClaw systems. Neither section supplies WF or the combined failure count.
    const prose = html.replace(/\s+/g, ' ');
    const rates = prose.match(/WR is the hardest condition, with pass rates of (\d+), (\d+) and (\d+)% for DeepSeek V4\.1 Flash, Gemini 3\.8 Flash and GPT-5\.6 Sol\b/);
    const timeout = prose.match(/for DeepSeek V4\.1 Flash, longer workflows alone[^<]+?\((\d+) of its (\d+) failed workflow runs reach the five-hour limit\)/i);
    if (!rates || !timeout || !prose.includes('In WF and WR, each of the eight workflows is run three times (24 runs per condition)')) {
      throw new Error('CompMat-Bench section 5.2 changed');
    }
    for (const [i, name] of ['DeepSeek V4.1 Flash', 'Gemini 3.8 Flash', 'GPT-5.6 Sol'].entries()) {
      details(name).workflowReduced = count(rates[i + 1]);
    }
    details('DeepSeek V4.1 Flash').workflowTimeouts = count(timeout[1]);
    details('DeepSeek V4.1 Flash').workflowFailed = count(timeout[2]);

    const counts = manifest.summary.counts;
    const passes = manifest.summary.passes;
    const rows: LeaderboardRow[] = [];

    for (const [id, total] of Object.entries(counts.full94 ?? {})) {
      const passed = passes.full94?.[id];
      if (typeof passed !== 'number' || !(total > 0)) continue;
      const meta = MODEL_META[id] ?? { model: id.replace(/_/g, '-'), harness: 'MatClaw' };
      const metrics: Record<string, number> = { passes: passed, ...extra.get(id) };
      extra.delete(id);
      // Read only summary counters. An omitted rerun counter is not an explicit zero.
      for (const [campaign, key] of [['full94', 'fullReruns'], ['reduced52', 'reducedReruns'], ['repeat20x5', 'repeatReruns'], ['workflow', 'workflowReruns']]) {
        const reruns = manifest.summary.reruns_after_infrastructure_failure[campaign + '/' + id];
        if (reruns !== undefined) metrics[key] = reruns;
      }
      for (const [campaign, key, expected] of [['reduced52', 'reducedPassed', 52], ['repeat20x5', 'repeatPassed', 100], ['workflow', 'workflowPassed', 48]] as const) {
        const value = passes[campaign]?.[id];
        if (value === undefined) continue;
        if (counts[campaign]?.[id] !== expected) throw new Error('CompMat-Bench denominator changed for ' + campaign);
        metrics[key] = value;
      }

      const cats = catStats.get(id);
      if (cats) {
        if (cats.inputs.total > 0) metrics.inputs = pct(cats.inputs.pass, cats.inputs.total, 1);
        if (cats.outputs.total > 0) metrics.outputs = pct(cats.outputs.pass, cats.outputs.total, 1);
        if (cats.run.total > 0) metrics.run = pct(cats.run.pass, cats.run.total, 1);
      }

      const redCount = counts.reduced52?.[id];
      const redPass = passes.reduced52?.[id];
      if (redCount && typeof redPass === 'number') metrics.reduced52 = pct(redPass, redCount, 3);

      const repCount = counts.repeat20x5?.[id];
      const repPass = passes.repeat20x5?.[id];
      if (repCount && typeof repPass === 'number') metrics.repeat20x5 = pct(repPass, repCount, 3);

      const wfCount = counts.workflow?.[id];
      const wfPass = passes.workflow?.[id];
      if (wfCount && typeof wfPass === 'number') metrics.workflow = pct(wfPass, wfCount, 3);

      const totalCost = costById.get(id);
      let cost: number | undefined;
      if (totalCost !== undefined) {
        metrics.totalCost = totalCost;
        cost = Number((totalCost / total).toPrecision(4));
      }

      rows.push({
        model: meta.model,
        setting: 'Full guidance',
        harness: meta.harness,
        score: pct(passed, total, 2),
        trials: 1,
        ...(cost !== undefined ? { cost } : {}),
        metrics,
      });
    }

    if (rows.length < 4) {
      throw new Error(`Expected at least 4 rows from CompMat-Bench manifest, got ${rows.length}`);
    }
    if (extra.size) throw new Error('CompMat-Bench unmatched paper rows');
    return rows;
  },
};

export default board;
