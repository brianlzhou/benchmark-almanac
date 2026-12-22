// Modal publishes the per-workload means and ranking modes. The same edition on
// Harbor supplies the confidence level, submission dates, repeats and entry URLs.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { jsLiteral, jsonAfter, nextFlight, tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://modal.com/benchmark';
const HUB = 'https://hub.harborframework.com/datasets/modal/modal-bench';
const tasks = [
  'custom-voice-llm-serving', 'realtime-tts-websocket', 'coding-sandbox-control-plane', 'sla-finetune-scheduler',
  'vae-latent-fanout', 'embedding-backfill-cost', 'rollout-sandbox-quota', 'account-lora-finetune',
  'doc-ingest-latency', 'tenant-sandbox-budgets', 'embedding-vendor-failover', 'burst-pretrain-cost-ceiling',
  'desktop-sandboxes', 'rl-sandbox-rollouts', 'eu-record-deidentification', 'intent-router-vendor-parity',
].map((name, i) => 'modal-' + String(i + 1).padStart(3, '0') + '-' + name);
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  wallMinutes: { name: 'Mean wall time per run', unit: 'minutes', better: 'lower' },
  estimatedDevCost: { name: 'Estimated development cost per run', unit: 'usd', better: 'lower',
    note: 'Modal marks this cost as approximate. It includes agent tokens and Modal compute.' },
  performanceTier: { name: 'Performance tier', unit: 'index', better: 'lower',
    note: 'Modal groups statistically indistinguishable agents in the same tier.' },
  timeTier: { name: 'Time-efficiency tier', unit: 'index', better: 'lower' },
  costTier: { name: 'Cost-effectiveness tier', unit: 'index', better: 'lower' },
  timeEfficiency: { name: 'Time-efficiency', unit: 'score', better: 'higher' },
  costEffectiveness: { name: 'Cost-effectiveness', unit: 'score', better: 'higher' },
};
for (const id of tasks) {
  const key = id.slice(6, 9);
  parts['task' + key] = { name: id, group: 'Workload', unit: 'score', note: 'Mean verifier score on the published 0–1 scale.' };
  stats['seconds' + key] = { name: 'Mean wall time · ' + id, unit: 'seconds', better: 'lower' };
  stats['cost' + key] = { name: 'Mean development cost · ' + id, unit: 'usd', better: 'lower',
    note: 'Modal marks Grok 4.7 costs as approximate.' };
}

type Modes = { performance: number; time: number; cost: number };
type Agent = {
  name: string; harness: string; effort: string; modeTag?: string; openWeight: boolean;
  score: number; ciHalf: number; costUsd: number; costEstimated?: boolean; wallTimeMin: number;
  tiers: Modes; composite: Modes;
  taskMeans: Record<string, { score: number; costUsd: number; wallTimeS: number }>;
};
type Entry = {
  id: string; rank: number; status: string; created_at: string;
  metadata: { model: string; harness: string; effort: string; open_weight: boolean };
  metrics: { score: number; score_ci95: number; dev_cost_usd: number; wall_time_min: number; tier: number };
};
const valid = (value: number, max = Infinity) => Number.isFinite(value) && value >= 0 && value <= max;

export function modalBench(html: string, hub: string): LeaderboardRow[] {
  const marker = 'repeats:5,taskCount:16,agents:';
  const sections = html.split(marker);
  const payload = nextFlight(hub);
  if (sections.length !== 2 || !sections[1].startsWith('[') || payload.split('"rows":').length !== 2 ||
      !payload.includes('Mean verifier score / 100 (± 95% CI) across 16 tasks.') ||
      !payload.includes('Mean agent token + Modal compute cost per run (USD).') ||
      !payload.includes('Mean wall time per run.') || !text(html).includes('Time-efficiency Cost Cost-effectiveness'))
    throw new Error('Modal-Bench edition or score definition changed');
  // The inline data omits the leading zero in fractions. Only parse literals, never evaluate the page.
  const agents = jsLiteral<Agent[]>(sections[1].replace(/:\.(\d)/g, ':0.$1'), 0);
  const entries = jsonAfter<Entry[]>(payload, '"rows":');
  const grids = tables(hub);
  const [header, ...rows] = grids[0] ?? [];
  const protocol = 'Official Modal-Bench v1 results across ' + agents.length + ' coding agents on 16 production Modal workloads ' +
    '(5 runs per task; 2 for Claude Fable 5.1 and Gemini 4 Argon). Thinking effort set to provider default; Modal skill installed.';
  if (!Array.isArray(agents) || agents.length < 30 || agents.length !== entries.length || rows.length !== agents.length ||
      grids.length !== 1 || !text(hub).includes(protocol) ||
      header.map(c => c.text).join('|') !== '#|Model|Harness|Effort|Tier|Verifier Score|Dev Cost|Wall Time|Open Weight|Submitted')
    throw new Error('Modal-Bench coverage or protocol changed');

  for (const model of ['Claude Fable 5.1', 'Gemini 4 Argon']) {
    if (agents.filter(a => a.name === model).length !== 1) throw new Error('Modal-Bench trial exceptions changed');
  }
  const identities = new Set<string>();
  const links = new Set<string>();
  return agents.map((a, i) => {
    const entry = entries[i], m = entry.metrics, h = entry.metadata;
    const [rank, model, harness, setting, tier, display, cost, time, open, submitted] = rows[i].map(c => c.text);
    const key = JSON.stringify([model, harness, setting]);
    const href = rows[i][1]?.html.match(/href="(\/orgs\/modal\/datasets\/modal-bench\/latest\/leaderboards\/v1\/entries\/[\da-f-]{36})"/)?.[1];
    if (rows[i].length !== 10 || !model || !setting || !harness || !href || links.has(href) || identities.has(key) ||
        !href.endsWith('/' + entry.id) || entry.status !== 'display' || entry.rank !== i + 1 || rank !== String(entry.rank) ||
        model !== a.name || model !== h.model || harness !== a.harness || harness !== h.harness ||
        setting !== [a.effort, a.modeTag].filter(Boolean).join(' · ') || setting !== h.effort ||
        typeof a.openWeight !== 'boolean' || a.openWeight !== h.open_weight || open !== (a.openWeight ? 'Yes' : '- No'))
      throw new Error('Modal-Bench configuration mismatch: ' + key);
    identities.add(key);
    links.add(href);
    const date = new Date(submitted + ' UTC').toISOString().slice(0, 10);
    if (!/^[A-Z][a-z]{2} \d{1,2}, \d{4}$/.test(submitted) || !entry.created_at.startsWith('$D' + date + 'T'))
      throw new Error('Modal-Bench submission date changed');
    if (!valid(m.score, 100) || +m.score.toFixed(2) !== m.score || m.score !== a.composite.performance || !valid(a.score, 100) ||
        !valid(a.ciHalf, 100) || +a.ciHalf.toFixed(1) !== a.ciHalf || a.ciHalf !== m.score_ci95 || Math.round(m.score * 10 + 1e-8) !== a.score * 10 ||
        display !== a.score.toFixed(1) + ' ± ' + a.ciHalf.toFixed(1) || !valid(a.costUsd) || !a.costUsd || a.costUsd !== m.dev_cost_usd ||
        (a.costEstimated !== undefined && typeof a.costEstimated !== 'boolean') ||
        cost !== (a.costEstimated ? '≈$' : '$') + a.costUsd.toFixed(2) ||
        !valid(a.wallTimeMin) || time !== a.wallTimeMin + 'm' || a.wallTimeMin !== m.wall_time_min ||
        ![a.tiers.performance, a.tiers.time, a.tiers.cost].every(v => Number.isInteger(v) && v >= 0) ||
        tier !== 'Tier ' + m.tier || a.tiers.performance !== m.tier || !valid(a.composite.time, 100) ||
        !valid(a.composite.cost, 100) || Object.keys(a.taskMeans).length !== tasks.length)
      throw new Error('Modal-Bench measurement mismatch: ' + model);
    const metrics: Record<string, number> = {
      wallMinutes: a.wallTimeMin, performanceTier: a.tiers.performance, timeTier: a.tiers.time, costTier: a.tiers.cost,
      timeEfficiency: a.composite.time, costEffectiveness: a.composite.cost,
    };
    if (a.costEstimated) metrics.estimatedDevCost = a.costUsd;
    for (const id of tasks) {
      const v = a.taskMeans[id];
      if (!v || !valid(v.score, 1) || !valid(v.costUsd) || !valid(v.wallTimeS))
        throw new Error('Invalid Modal-Bench workload: ' + id);
      const suffix = id.slice(6, 9);
      metrics['task' + suffix] = v.score;
      metrics['seconds' + suffix] = v.wallTimeS;
      metrics['cost' + suffix] = v.costUsd;
    }
    const score = m.score;
    return { model, harness, setting, date, open: a.openWeight, score, metrics, link: new URL(href, HUB).href,
      trials: ['Claude Fable 5.1', 'Gemini 4 Argon'].includes(model) ? 2 : 5,
      low: Number((score - a.ciHalf).toFixed(2)), high: Number((score + a.ciHalf).toFixed(2)),
      cost: a.costEstimated ? undefined : a.costUsd, preserveSourceNumbers: true };
  });
}

const board: Leaderboard = {
  benchmark: 'modal-bench', url: PAGE, feed: PAGE + ' and ' + HUB,
  terms: 'Modal publishes its aggregate agent results on its benchmark page and in the public Harbor Hub dataset.',
  harnesses: 'system', parts, stats,
  async fetch() {
    const [html, hub] = await Promise.all([fetchText(PAGE), fetchText(HUB)]);
    return modalBench(html, hub);
  },
};
export default board;
