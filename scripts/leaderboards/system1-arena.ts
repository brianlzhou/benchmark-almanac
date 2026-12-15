// S1-Arena's makers publish their leaderboard as one JSON file in the benchmark's own repository, and the file
// carries its own scoring rules, so the board's headline sentence is read from the feed (headlineFromFeed).
//
// The headline is the published accuracy over the 13 non-agentic domains only. It is a mean over tasks, not over
// domains, so it cannot be rebuilt from the 13 domain scores the same file prints: for Claude Opus 5.5 the feed
// gives 0.8114 while the plain mean of its domains is 0.7990 and the request-weighted mean is 0.8119. The importer
// therefore copies the published number and never computes one.
//
// The benchmark's agentic half stays separate. The feed keeps it in its own `agentic` block, and for five models it
// was run under a different model id than the static half (GPT-6 Luna and GPT-5.6 Luna through Bedrock rather than
// Copilot, gpt-oss-20b at a different thinking budget, two Decision-2.0 models without a pinned commit), so its
// numbers are other measures of a different run and never part of the score.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://tianyucodings.github.io/S1-Arena/';
const FEED = 'https://raw.githubusercontent.com/TianyuCodings/S1-Arena/HEAD/leaderboard/results.json';

/** The feed's own shape. Only the fields the board publishes for every entry. */
interface Feed {
  benchmark: string;
  updated: string;
  non_agentic: {
    requests: number;
    domains: { id: string; short: string; name: string; group: string }[];
    groups: Record<string, string>;
    accuracy: string;
    brier: string;
    latency: string;
    cost: string;
  };
  agentic: { environments: number; step_accuracy: string; loop_success: string };
  models: FeedModel[];
}
interface FeedModel {
  name: string;
  family: string;
  probabilities: string;
  reasons: boolean;
  ids: { static: string | null; agentic: string | null };
  link: string | null;
  accuracy: number | null;
  brier: number | null;
  groups: Record<string, number> | null;
  domains: Record<string, number> | null;
  latency_ms: number;
  latency_where: string;
  cost_per_1k_requests: { value: number; unit: string; usd: number | null } | null;
  output_tokens: number;
  agentic: { step_accuracy: number; loop_success: number; steps_unanswered: number; decisions_unanswered: number } | null;
  rank: number | null;
}

/** The 13 domains the score covers, in the feed's own order, as metric keys. */
const DOMAIN_KEY: Record<string, string> = {
  basic_cls: 'basicCls', know: 'know', social: 'social', pro: 'pro', ret: 'ret', struct: 'struct', code: 'code',
  fore: 'fore', dialog: 'dialog', batch: 'batch', judge: 'judge', safety: 'safety', route: 'route',
};
/** The three sections the feed aggregates those domains into. Published means, not sums of the domain scores. */
const SECTION_KEY: Record<string, string> = { text: 'text', applied: 'applied', control: 'control' };
const SECTION_NAME: Record<string, string> = { text: 'Text and knowledge', applied: 'Applied decisions', control: 'Evaluation and control' };

const USD = 'USD';
const GPU = 'GPU-seconds (H100-equivalent)';
/** The board marks a model's weights only through these two families. It says nothing about a System-1 model's. */
const OPEN: Record<string, boolean> = { 'Open LLM': true, 'Closed LLM': false };

function requireSource(condition: unknown, label: string): asserts condition {
  if (!condition) throw new Error('S1-Arena changed ' + label);
}
const pct = (v: number) => Math.round(v * 1e6) / 1e4;
const seconds = (ms: number) => Number((ms / 1000).toFixed(4));

/** Every number the board publishes for one entry beyond its score. Exported so the malformed-source tests can reach it. */
export function buildRows(feed: Feed): LeaderboardRow[] {
  const na = feed.non_agentic;
  requireSource(feed.benchmark === 'S1-Arena', 'its name');
  requireSource(/^\d{4}-\d\d-\d\d$/.test(feed.updated), 'the date of its file');
  requireSource(Array.isArray(na?.domains) && na.domains.length === 13, 'the 13 non-agentic domains');
  requireSource(new Set(na.domains.map(d => d.id)).size === 13, 'the distinct domains');
  const expectedGroups: Record<string, string> = {
    basic_cls: 'text', know: 'text', social: 'text', pro: 'applied', ret: 'applied', struct: 'applied',
    code: 'applied', fore: 'applied', dialog: 'applied', batch: 'applied', judge: 'control', safety: 'control', route: 'control',
  };
  requireSource(na.domains.every(d => Object.hasOwn(expectedGroups, d.id) && d.group === expectedGroups[d.id]), 'the domains in each section');
  requireSource(na.domains.every((d) => DOMAIN_KEY[d.id] && SECTION_KEY[d.group] && na.groups?.[d.group] === SECTION_NAME[d.group]), 'the domains it scores');
  requireSource(Object.keys(na.groups).length === 3 && Object.keys(na.groups).every((g) => SECTION_KEY[g]), 'the three sections');
  requireSource(na.accuracy === 'mean over the tasks of the 13 domains; a question without an answer is wrong', 'the rule behind its score');
  requireSource(na.latency === 'median time of a single request', 'the latency statistic');
  requireSource(na.cost === 'per 1,000 requests: USD for hosted models, H100-equivalent GPU-seconds for local models', 'the cost basis');
  requireSource(Number.isInteger(na.requests) && na.requests > 0, 'the size of the scored set');
  requireSource(Number.isInteger(feed.agentic?.environments) && feed.agentic.environments > 0, 'the closed-loop environments it played');
  requireSource(Array.isArray(feed.models) && feed.models.length >= 25, 'the models it lists');

  const out: LeaderboardRow[] = [];
  const ranks: number[] = [];
  const names = new Set<string>();
  for (const m of feed.models) {
    requireSource(typeof m.name === 'string' && m.name.trim() === m.name && m.name && !names.has(m.name), 'its model names');
    names.add(m.name);
    requireSource(['Closed LLM', 'Open LLM', 'System-1 model'].includes(m.family), 'the family of ' + m.name);
    requireSource(typeof m.latency_ms === 'number' && m.latency_ms > 0, 'the latency of ' + m.name);
    requireSource(typeof m.output_tokens === 'number' && m.output_tokens >= 0, 'the output tokens of ' + m.name);
    // An entry with no accuracy played the agentic half only, so the board gives it no rank and no place in the
    // ranking this importer reads. It is left out rather than scored on another part of the benchmark.
    if (m.accuracy === null) {
      requireSource(m.rank === null && m.domains === null && m.groups === null && m.agentic, 'an entry it leaves unranked (' + m.name + ')');
      continue;
    }
    requireSource(typeof m.accuracy === 'number' && m.accuracy > 0 && m.accuracy <= 1, 'the score of ' + m.name);
    requireSource(Number.isInteger(m.rank) && m.rank! > 0, 'the rank of ' + m.name);
    requireSource(typeof m.ids?.static === 'string' && m.ids.static, 'the run it scored for ' + m.name);
    requireSource(typeof m.brier === 'number' && m.brier >= 0, 'the Brier score of ' + m.name);
    ranks.push(m.rank!);

    requireSource(m.domains && Object.keys(m.domains).length === 13 && m.groups && Object.keys(m.groups).length === 3, 'the scope of ' + m.name);
    requireSource(typeof m.latency_where === 'string' && m.latency_where && typeof m.probabilities === 'string' && m.probabilities && typeof m.reasons === 'boolean', 'the serving conditions of ' + m.name);
    const metrics: Record<string, number> = {
      brier: m.brier, latency: seconds(m.latency_ms), reportedRank: m.rank!, meanOutput: m.output_tokens,
    };
    for (const d of na.domains) {
      const v = m.domains?.[d.id];
      requireSource(typeof v === 'number' && v >= 0 && v <= 1, 'the ' + d.id + ' score of ' + m.name);
      metrics[DOMAIN_KEY[d.id]] = pct(v);
    }
    for (const g of Object.keys(na.groups)) {
      const v = m.groups?.[g];
      requireSource(typeof v === 'number' && v >= 0 && v <= 1, 'the ' + g + ' section score of ' + m.name);
      metrics[SECTION_KEY[g]] = pct(v);
    }
    // Cost is US dollars for a hosted model and H100-equivalent GPU-seconds for a local one, both per 1,000
    // requests. Only the dollars go in the cost column, which the site compares as dollars per request.
    const c = m.cost_per_1k_requests;
    let cost: number | undefined;
    if (c) {
      requireSource(typeof c.value === 'number' && c.value > 0 && (c.unit === USD || c.unit === GPU), 'the cost unit of ' + m.name);
      requireSource(c.unit === USD ? c.usd === c.value : c.usd === null, 'the dollars it reports for ' + m.name);
      if (c.unit === USD) {
        metrics.usdPerThousand = c.usd!;
        cost = Number((c.usd! / 1000).toFixed(9));
      }
      else metrics.costGpuSeconds = c.value;
    }
    if (m.agentic) {
      const a = m.agentic;
      requireSource(['step_accuracy', 'loop_success', 'steps_unanswered', 'decisions_unanswered'].every(k => Object.hasOwn(a, k)), 'the four agentic results of ' + m.name);
      requireSource(typeof m.ids.agentic === 'string' && m.ids.agentic, 'the agentic run of ' + m.name);
      for (const [k, v] of Object.entries(a)) requireSource(typeof v === 'number' && v >= 0 && v <= 1, 'the agentic ' + k + ' of ' + m.name);
      metrics.stepAccuracy = pct(a.step_accuracy);
      metrics.loopSuccess = pct(a.loop_success);
      metrics.stepsUnanswered = pct(a.steps_unanswered);
      metrics.decisionsUnanswered = pct(a.decisions_unanswered);
    }
    const row: LeaderboardRow = {
      // Use the exact Red Hat checkpoint. The shorter display name resolves to a different registry entry.
      model: m.name === 'Llama-3.3-70B' && m.ids.static.startsWith('RedHatAI/') ? m.ids.static.split('@')[0].replace('/', ' ') : m.name,
      // the published number, never a mean this importer computes
      score: Math.round(m.accuracy * 1e4) / 100,
      // The feed's update date does not date each run.
      setting: [m.ids.static, m.latency_where, m.probabilities, m.reasons ? 'reasons' : 'no reasons',
        m.agentic && m.ids.agentic !== m.ids.static ? 'agentic run ' + m.ids.agentic : ''].filter(Boolean).join(' · '),
      tokens: m.output_tokens,
      metrics,
    };
    if (cost !== undefined) row.cost = cost;
    if (m.family in OPEN) row.open = OPEN[m.family];
    out.push(row);
  }
  // The feed ranks by exactly this number, so its order has to be the order of the scores it publishes.
  requireSource(ranks.length >= 25 && [...ranks].sort((a, b) => a - b).every((r, i) => r === i + 1), 'its ranking');
  const byRank = feed.models.filter((m) => m.rank !== null).sort((a, b) => a.rank! - b.rank!);
  requireSource(byRank.every((m, i) => i === 0 || byRank[i - 1].accuracy! >= m.accuracy!), 'the order of its ranking');
  return out;
}

/** The board's own account of its score, rebuilt from the rules the feed carries. */
export function headlineOf(feed: Feed): string {
  const na = feed.non_agentic;
  return 'The authors report accuracy across ' + na.requests.toLocaleString('en-US') + ' requests in ' + na.domains.length +
    ' non-agentic domains. Their scoring rule is “' + na.accuracy + '”. ' +
    'They report single-step results and performance in ' + feed.agentic.environments + ' closed-loop environments separately.';

}

const parts: Record<string, BoardPart> = {
  text: { name: 'Text and knowledge', group: 'Sections', note: 'The board’s published mean over the three text domains, which is not the mean of their printed scores.' },
  applied: { name: 'Applied decisions', group: 'Sections', note: 'The board’s published mean over the seven applied domains, which is not the mean of their printed scores.' },
  control: { name: 'Evaluation and control', group: 'Sections', note: 'The board’s published mean over the three control domains, which is not the mean of their printed scores.' },
  basicCls: { name: 'Basic text classification', group: 'Text and knowledge' },
  know: { name: 'Knowledge and reasoning', group: 'Text and knowledge' },
  social: { name: 'Subjective and social judgments', group: 'Text and knowledge' },
  pro: { name: 'Professional domains', group: 'Applied decisions' },
  ret: { name: 'Retrieval, ranking and matching', group: 'Applied decisions' },
  struct: { name: 'Structured data, tables and logs', group: 'Applied decisions' },
  code: { name: 'Code', group: 'Applied decisions' },
  fore: { name: 'Forecasting', group: 'Applied decisions' },
  dialog: { name: 'Dialogue and interaction', group: 'Applied decisions' },
  batch: { name: 'Batch semantic processing', group: 'Applied decisions' },
  judge: { name: 'LLM-as-judge and evaluators', group: 'Evaluation and control' },
  safety: { name: 'Safety and moderation', group: 'Evaluation and control' },
  route: { name: 'Routing and orchestration', group: 'Evaluation and control' },
};

const stats: Record<string, BoardStat> = {
  reportedRank: { name: 'Published rank', unit: 'count', better: 'lower' },
  meanOutput: { name: 'Mean output tokens per request', unit: 'tokens', better: 'lower' },
  usdPerThousand: { name: 'Price per 1,000 hosted requests', unit: 'usd', better: 'lower' },
  brier: { name: 'Brier score', unit: 'brier', better: 'lower', note: 'The squared distance between the predicted distribution and the gold distribution, over the same questions as the score.' },
  latency: { name: 'Median latency of one request', unit: 'seconds', better: 'lower', note: 'The authors time remote services over the network and local models on A100 or H100 GPUs. Compare results within the same serving setup.' },
  costGpuSeconds: { name: 'H100-equivalent GPU-seconds per 1,000 requests', unit: 'seconds', better: 'lower', note: 'What the board reports instead of a price for the models it serves on its own GPUs. Hosted models have a dollar cost instead.' },
  stepAccuracy: { name: 'Agentic single-step accuracy', unit: '%', better: 'higher', note: 'Accuracy on static agent single steps, which are not in the score. The board runs this half under its own model ids, and for five models those differ from the ids behind the score.' },
  loopSuccess: { name: 'Closed-loop success rate', unit: '%', better: 'higher', note: 'The mean success rate over the closed-loop environments that every listed model played and that define success, which is a subset of the environments the board ran.' },
  stepsUnanswered: { name: 'Agentic single steps left unanswered', unit: '%', better: 'lower', note: 'The authors count unanswered questions as incorrect.' },
  decisionsUnanswered: { name: 'Closed-loop decisions left unanswered', unit: '%', better: 'lower' },
};

const board: Leaderboard = {
  benchmark: 'system1-arena',
  url: PAGE,
  feed: FEED,
  terms: 'The benchmark’s makers publish this leaderboard file in their own public repository, whose code is Apache-2.0 and whose generated requests are CC BY 4.0.',
  headlineFromFeed: true,
  chart: {
    title: 'Overall accuracy vs. latency',
    x: { key: 'latency', label: 'Median latency per request', unit: 's', better: 'lower', log: true },
    y: { key: 'score', label: 'Overall accuracy', unit: '%', better: 'higher' },
    note: 'The authors compare accuracy with median response time for local and hosted models.',
  },
  exactMetrics: [...Object.keys(parts), ...Object.keys(stats)],
  parts,
  stats,
  // The board's "OpenAI Decisions API" entry runs gpt-6-luna behind OpenAI's decisions endpoint and sits beside a
  // separate "GPT-6 Luna" entry run through Copilot. They are different runs of different services, so neither this
  // file nor data/board-aliases.json should ever point that name at the model: one would overwrite the other.
  async fetch() {
    const feed = await fetchJson<Feed>(FEED);
    const rows = buildRows(feed);
    this.headline = headlineOf(feed);
    return rows;
  },
};
export default board;
