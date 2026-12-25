// QuickGameBench reports normalized performance per play and a 20-game mean.
// The human panel runs separately. The oracle and idle-agent are script controls.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import { fetchJson, today } from '../lib/util.ts';

const feed = 'https://quickgamebench.com/leaderboard/rows.json';
export const games: Record<string, string> = {
  'balloon-guard': 'Balloon Guard',
  'beam-up': 'Beam Up',
  'belt-jigsaw': 'Belt Jigsaw',
  'bounce-catch': 'Bounce Catch',
  'butter-pan': 'Butter Pan',
  'circles': 'Circles',
  'clear-two': 'Clear Two',
  'cup-shuffle': 'Cup Shuffle',
  'juggle-desk': 'Juggle Desk',
  'ledge-hop': 'Ledge Hop',
  'marsh-shot': 'Marsh Shot',
  'orchard-slash': 'Orchard Slash',
  'paddle-bounce': 'Paddle Bounce',
  'prism-vault': 'Prism Vault',
  'reef-keeper': 'Reef Keeper',
  'sheepdog': 'Sheepdog',
  'sinking-floor': 'Sinking Floor',
  'star-corridor': 'Star Corridor',
  'summit-rush': 'Summit Rush',
  'tide-turn': 'Tide Turn',
};

// Different interfaces for the same model can have very different scores.
// The trial link identifies Nemotron Omni. Keep the FP8 Qwen checkpoint unlinked.
export const originalRuns: [string, string, string, string | null][] = [
  ['gpt-6.1-terra', 'openai-skydive', 'reasoning', 'gpt-6-1-terra'],
  ['Qwen/Qwen4-35B-A3B-FP8', 'local-inference', 'reasoning', null],
  ['gpt-6.3-astra', 'codex-agent-sdk', 'reasoning', 'gpt-6-3-astra'],
  ['tml/Inkling-2-Mini', 'local-inference', 'reasoning', 'inkling-2-mini'],
  ['claude-opus-5-5', 'claude-agent-sdk', 'reasoning', 'claude-opus-5-5'],
  ['claude-sonnet-5-6', 'claude-agent-sdk', 'reasoning', 'claude-sonnet-5-6'],
  ['baselabs/mammoth-1', 'local-decisions', 'decision', 'mammoth-1'],
  ['claude-opus-5-6', 'claude-agent-sdk', 'reasoning', 'claude-opus-5-6'],
  ['claude-fable-5-2', 'claude-agent-sdk', 'reasoning', 'claude-fable-5-2'],
  ['gpt-6.2-sol', 'codex-agent-sdk', 'reasoning', 'gpt-6-2-sol'],
  ['claude-sonnet-5-5', 'claude-agent-sdk', 'reasoning', 'claude-sonnet-5-5'],
  ['claude-haiku-5-5', 'claude-agent-sdk', 'reasoning', 'claude-haiku-5-5'],
  ['gpt-6-luna', 'openai-decisions', 'decision', 'gpt-6-luna'],
  ['jev-1.14.0', 'jev-decisions', 'decision', 'jev-1-14-0'],
  ['gpt-6.1-terra', 'codex-agent-sdk', 'reasoning', 'gpt-6-1-terra'],
  ['gpt-realtime-2.1-mini', 'openai-realtime', 'reasoning', 'gpt-realtime-2-1-mini'],
  ['gpt-6-luna', 'codex-agent-sdk', 'reasoning', 'gpt-6-luna'],
  ['nvidia/Nemotron-3-Nano', 'local-inference', 'reasoning', 'nemotron-3-nano-omni-30b-a3b'],
  ['Qwen/Qwen3.5-9B', 'local-inference', 'reasoning', 'qwen3-5-9b'],
  ['Qwen/Qwen3.5-0.8B', 'local-inference', 'reasoning', 'qwen3-5-0-8b'],
];

type Play = { performance: number; trace: string; latency?: number };
type Game = Play & { plays?: Play[] };
type Run = {
  agent: string; model: string; type: string; trials: string; performance: number;
  cost: string | null; latency?: number; games: Record<string, Game>; rank: number;
};
type Feed = { games: { name: string; title: string }[]; rows: Run[] };
type Resolve = (name: string) => string | undefined;

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Review QuickGameBench ' + field);
}
const rate = (n: number) => Number.isFinite(n) && n >= 0 && n <= 1;
const duration = (n?: number) => n !== undefined && Number.isFinite(n) && n > 0;
// Both the inputs and the result can be rounded to three decimals.
const agrees = (n: number, values: number[]) => Math.abs(n - values.reduce((s, v) => s + v, 0) / values.length) <= 0.00100001;
const job = /^https:\/\/hub\.harborframework\.com\/orgs\/gstar-2026-team-project\/jobs\/[a-f0-9-]+\/trials$/;
const trial = /^https:\/\/hub\.harborframework\.com\/orgs\/gstar-2026-team-project\/jobs\/[a-f0-9-]+\/trials\/[a-f0-9-]+$/;
const linkedModels = new Map([
  ['tml/Inkling-2-Mini', 'thinkingmachines/Inkling-2-Mini'],
  ['nvidia/Nemotron-3-Nano', 'nvidia/Nemotron-3-Nano-Omni-30B-A3B-Reasoning-BF16'],
]);
const recording = /^https:\/\/quickgamebench\.com\/recordings\/\?id=[a-z0-9-]+$/;
const identity = (model: string, agent: string) => JSON.stringify([model, agent]);
const reviewed = new Map(originalRuns.map(([model, agent, type], index) => [identity(model, agent), { type, index }]));
const sdk = new Map([['codex-agent-sdk', 'codex'], ['claude-agent-sdk', 'claude-agent-sdk']]);

export function quickGameResults(data: Feed, resolve: Resolve, retrieved: string) {
  const keys = Object.keys(games);
  check(Array.isArray(data.games) && data.games.length === keys.length &&
    new Set(data.games.map(g => g.name)).size === keys.length &&
    data.games.every(g => Object.hasOwn(games, g.name) && games[g.name] === g.title), 'game set');
  check(Array.isArray(data.rows) && data.rows.length >= originalRuns.length + 2, 'participants');
  const table: MeasureTable = {
    key: 'live-game-plays', title: 'Three plays per game', source: feed, retrieved,
    locator: 'Leaderboard JSON, games and plays for each AI configuration',
    condition: 'The game continues while the agent chooses an action. Each score ranges from zero to one. A score of one clears the game.',
    note: 'The three plays appear in source order. The desktop app does not report latency. This table excludes scripted controls and the human panel.',
    displayDecimals: 3,
    columns: [
      ...[1, 2, 3].map(n => ({ name: 'Play ' + n, definition: 'Normalized performance on play ' + n + '.',
        unit: 'score', kind: 'score' as const, better: 'higher' as const })),
      ...['Game', 'Play 1', 'Play 2', 'Play 3'].map(label => ({ name: label + ' latency',
        definition: 'Mean seconds per model request for ' + label.toLowerCase() + '.', unit: 'seconds', kind: 'stat' as const, better: 'lower' as const })),
    ], rows: [],
  };
  const rows: LeaderboardRow[] = [];
  const runs = new Set<string>();
  const traces = new Set<string>();
  const links = new Set<string>();
  // Preserve row anchors when the site reranks the same configurations.
  const position = (r: Run) => reviewed.get(identity(r.model, r.agent))?.index ?? originalRuns.length;
  for (const r of [...data.rows].sort((a, b) => position(a) - position(b))) {
    const { model, agent, performance: score, trials: link } = r;
    const id = identity(model, agent);
    const control = agent === 'oracle' || agent === 'idle-agent';
    const desktop = agent === 'openai-skydive';
    // Section 4 identifies the macOS app and this exact model. OpenAI documents
    // Skydive in ChatGPT Desktop. Do not infer the product for another pairing.
    if (desktop) check(model === 'gpt-6.1-terra', 'desktop product');
    check(typeof agent === 'string' && /^[a-z0-9-]+$/.test(agent) && typeof model === 'string' &&
      (control ? !model && r.type === 'script' : /^[\w./-]+$/.test(model) &&
        (r.type === 'decision' || r.type === 'reasoning')) && !runs.has(id), 'identity');
    check(!reviewed.has(id) || reviewed.get(id)!.type === r.type, 'agent type');
    runs.add(id);
    check(rate(score) && r.rank === 1 + data.rows.filter(v => v.performance > score).length, 'rank and score');
    const query = control ? '' : '?model=' + (linkedModels.get(model) ?? model);
    check(typeof link === 'string' && !links.has(link) &&
      (desktop ? link === 'https://quickgamebench.com/recordings/?all' :
        job.test(link.split('?')[0]) && link === link.split('?')[0] + query), 'result link');
    links.add(link);
    const list = keys.map(k => r.games[k]);
    check(Object.keys(r.games).length === keys.length && list.every(g => g && rate(g.performance)) &&
      agrees(score, list.map(g => g.performance)), 'game mean');
    if (control) {
      check(score === (agent === 'oracle' ? 1 : 0) && list.every(g => g.performance === score), 'script control');
      continue;
    }
    check(desktop ? r.cost === null && r.latency === undefined :
      typeof r.cost === 'string' && /^\$\d+\.\d\d$/.test(r.cost) && Number.isFinite(Number(r.cost.slice(1))) &&
      duration(r.latency) && agrees(r.latency!, list.map(g => g.latency!)), 'cost and latency');
    const modelId = resolve(model);
    const harnessId = sdk.get(agent);
    const metrics: Record<string, number> = {};
    let cleared = 0;
    for (const k of keys) {
      const g = r.games[k];
      const plays = g.plays;
      check(plays?.length === 3 && plays.some(p => p.trace === g.trace), 'three plays');
      for (const p of plays) {
        check(rate(p.performance) && (desktop ? p.latency === undefined : duration(p.latency)) &&
          typeof p.trace === 'string' && (desktop ? recording : trial).test(p.trace) && !traces.has(p.trace), 'play');
        traces.add(p.trace);
        if (p.performance === 1) cleared++;
      }
      check(agrees(g.performance, plays.map(p => p.performance)) &&
        (desktop ? g.latency === undefined : duration(g.latency) && agrees(g.latency!, plays.map(p => p.latency!))), 'play mean');
      metrics[k] = g.performance;
      table.rows.push({
        label: model, setting: agent + ' · ' + games[k], ...(modelId ? { model: modelId } : {}), ...(harnessId ? { harnessId } : {}),
        ...(desktop ? { productId: 'chatgpt' } : {}),
        values: [...plays.map(p => p.performance), g.latency ?? null, ...plays.map(p => p.latency ?? null)],
      });
    }
    metrics.cleared = cleared;
    if (r.latency !== undefined) metrics.latency = r.latency;
    const harness = desktop ? 'ChatGPT (Skydive)' : agent === 'codex-agent-sdk' ? 'Codex SDK' : agent;
    rows.push({ model, harness, score, trials: 3, link,
      ...(r.cost !== null ? { cost: Number(r.cost.slice(1)) } : {}), metrics, preserveSourceNumbers: true });
  }
  check([...reviewed.keys(), identity('', 'oracle'), identity('', 'idle-agent')].every(k => runs.has(k)), 'missing configuration');
  return { rows, tables: { quickgamebench: [table] } };
}

async function snapshot(resolve: Resolve, retrieved: string) {
  return quickGameResults(await fetchJson<Feed>(feed), resolve, retrieved);
}

const board: Leaderboard = {
  benchmark: 'quickgamebench',
  url: 'https://quickgamebench.com/#leaderboard', feed,
  terms: 'The project serves public leaderboard JSON. Its robots.txt lists no path restriction. The reader uses scores and links without opening recordings or traces.',
  headline: 'Mean normalized performance across 20 games with three plays each. A score of one clears a game. Cost covers one pass through the 20 games.',
  harnesses: 'system', showUnlistedHarness: true, costPer: 'run',
  aliasesOnly: true,
  aliases: Object.fromEntries(originalRuns.flatMap(([name, , , id]) => id ? [[name, id]] : [])),
  parts: games,
  stats: {
    latency: { name: 'Mean latency per request', unit: 'seconds', better: 'lower' },
    cleared: { name: 'Plays cleared out of 60', unit: 'count', better: 'higher', note: 'Count of published plays with a score of one.' },
  },
  fetchWithTables: snapshot,
  async fetch() { return (await snapshot(() => undefined, today())).rows; },
};
export default board;
