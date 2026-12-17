// Maze Bench ranks runs by the percentage of gems collected, with separate tool and budget settings.
// The official manifest links run shards. The 200M-token and $2000 views use the last eligible checkpoint.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchJson } from '../util.ts';

const url = 'https://mazebench.com/leaderboard/ai';
const feed = 'https://mazebench.com/data/ai-leaderboards.json';
type BudgetField = 'total_tokens' | 'cost_usd';
interface Stats {
  gems: number; rooms: number; moves: number; action?: number; actions?: number; cost_usd?: number;
  total_tokens: number; output_tokens?: number; input_tokens?: number; cached_input_tokens?: number; input_tokens_uncached?: number; responses?: number;
}
type Release = '1.0' | '1.1';
interface Entry extends Stats {
  benchmark_version: { benchmark_release: string; label: string };
  model: string; gem_total: number; room_total?: number; unique_tiles?: number; id: string; harness: string; reasoning: string; created_at: string;
  source_url?: string; time_spent_ms?: number; response_count?: number;
  series?: { performance?: Stats[]; performance_estimated?: boolean; verified_score_checkpoints?: Partial<Record<BudgetField, number>> };
}
interface Board { title: string; entries: Entry[] }
type Manifest = { parts: string[]; leaderboards: Board[] };

export function mazeRelease(entry: Pick<Entry, 'benchmark_version' | 'gem_total' | 'gems'>): Release {
  const { benchmark_release: release, label } = entry.benchmark_version ?? {};
  if ((release !== '1.0' && release !== '1.1') || !/^v1\.[01](?:\.\d+)?$/.test(label) ||
      !label.startsWith('v' + release) || !Number.isInteger(entry.gem_total) || entry.gem_total < 1 ||
      entry.gem_total > 100 || (release === '1.1' && entry.gem_total !== 100) ||
      !Number.isInteger(entry.gems) || entry.gems < 0 || entry.gems > entry.gem_total) {
    throw new Error('Unexpected Maze Bench release or gem count');
  }
  return release;
}

function checkpoint(e: Entry, field: BudgetField, limit: number) {
  const total = e[field];
  if (typeof total !== 'number' || total < (field === 'total_tokens' ? 150_000_000 : 0)) return;
  if (total <= limit) return e;
  const s = e.series;
  if (!s?.performance || (s.performance_estimated && s.verified_score_checkpoints?.[field] !== limit)) return;
  const above = s.performance.findIndex(p => Number(p[field]) > limit);
  const p = s.performance[above - 1];
  if (p && [p[field], p.gems, p.rooms, p.action, p.moves].every(v => typeof v === 'number' && v >= 0)) return p;
}

// One sync reads both releases from the same manifest and five large shards.
let pending: Promise<Record<Release, LeaderboardRow[]>> | undefined;
async function readMaze() {
  const manifest = await fetchJson<Manifest>(feed);
  const runs = new Set<string>();
  const rows: Record<Release, LeaderboardRow[]> = { '1.0': [], '1.1': [] };
  const add = (b: Board, e: Entry) => {
    if (!b || !e.model || !e.id || !Number.isFinite(e.gems)) throw new Error('Missing Maze Bench score');
    if (runs.has(e.id)) throw new Error('Duplicate Maze Bench run');
    runs.add(e.id);
    const release = mazeRelease(e);
    const budgets = [['200M tokens', checkpoint(e, 'total_tokens', 200_000_000)], ['$2000', checkpoint(e, 'cost_usd', 2000)], ['All', e]] as const;
    for (const [budget, p] of budgets) {
      if (!p) continue;
      const metrics: Record<string, number> = { gemsAvailable: e.gem_total, rooms: p.rooms, moves: p.moves, totalTokens: p.total_tokens };
      const act = p === e ? (e.actions ?? e.action) : p.action;
      if (typeof act === 'number' && Number.isFinite(act)) metrics.actions = act;
      const resp = p === e ? (e.response_count ?? e.responses) : p.responses;
      if (typeof resp === 'number' && Number.isFinite(resp)) metrics.responses = resp;
      if (typeof p.input_tokens_uncached === 'number' && Number.isFinite(p.input_tokens_uncached)) metrics.uncachedInputTokens = p.input_tokens_uncached;
      if (p === e) {
        if (typeof e.room_total === 'number' && Number.isFinite(e.room_total)) metrics.roomsAvailable = e.room_total;
        if (typeof e.unique_tiles === 'number' && Number.isFinite(e.unique_tiles)) metrics.uniqueTiles = e.unique_tiles;
        if (typeof e.input_tokens === 'number' && Number.isFinite(e.input_tokens)) metrics.inputTokens = e.input_tokens;
        if (typeof e.cached_input_tokens === 'number' && Number.isFinite(e.cached_input_tokens)) metrics.cachedInputTokens = e.cached_input_tokens;
        if (Number.isFinite(e.time_spent_ms)) metrics.latency = e.time_spent_ms! / 1000;
      }
      // The authors' leaderboardPercentage uses 100 for every run, even when gem_total varies.
      rows[release].push({ model: e.model, score: p.gems, setting: [b.title, budget, e.reasoning, e.benchmark_version.label, e.id].filter(Boolean).join(' · '),
        harness: e.model === 'claude-sonnet-5-5' ? 'Claude Code' : e.harness, date: e.created_at.slice(0, 10),
        cost: p.cost_usd ?? undefined, tokens: p.output_tokens ?? undefined, metrics,
        link: e.source_url || url + '?run=' + encodeURIComponent(e.id),
      });
    }
  };
  for (const b of manifest.leaderboards) for (const e of b.entries) add(b, e);
  for (const part of manifest.parts) {
    if (!/^\/data\/ai-leaderboards\.[a-f0-9]{64}\.json$/.test(part)) throw new Error('Unexpected Maze Bench shard');
    await new Promise(resolve => setTimeout(resolve, 1000));
    const shard = await fetchJson<{ entries: { board: number; entry: Entry }[] }>(new URL(part, feed).href);
    for (const r of shard.entries) add(manifest.leaderboards[r.board], r.entry);
  }
  if (runs.size < 77 || rows['1.0'].length < 96 || rows['1.1'].length < 96)
    throw new Error('Incomplete Maze Bench runs or budget views');
  return rows;
}

export function mazeBoard(release: Release): Leaderboard {
  return {
    benchmark: release === '1.1' ? 'maze-bench' : 'maze-bench-1-0', url, feed, costPer: 'run',
    headline: release === '1.1'
      ? 'Each gem counts for one percentage point. Epoch AI selects only ASCII runs without tools at the $2,000 limit.'
      : 'The authors award one percentage point per gem. They use a fixed target of 100 even when a historical run lists fewer gems.',
    terms: 'Public Maze Bench leaderboard manifest and score checkpoints published by the authors.',
    stats: {
      gemsAvailable: { name: 'Gems in the recorded world', unit: 'count' },
      rooms: { name: 'Rooms', unit: 'count', better: 'higher' },
      roomsAvailable: { name: 'Rooms available', unit: 'count' },
      uniqueTiles: { name: 'Unique tiles visited', unit: 'count', better: 'higher' },
      moves: { name: 'Moves', unit: 'count' },
      actions: { name: 'Actions', unit: 'count' },
      responses: { name: 'Model responses', unit: 'count' },
      totalTokens: { name: 'Total tokens', unit: 'tokens' },
      inputTokens: { name: 'Input tokens', unit: 'tokens' },
      cachedInputTokens: { name: 'Cached input tokens', unit: 'tokens' },
      uncachedInputTokens: { name: 'Uncached input tokens', unit: 'tokens' },
      latency: { name: 'Run latency', unit: 'seconds', better: 'lower' },
    },
    aliases: { 'muse-wonder-full-1.0': 'muse-wonder-full', 'nvidia/NVIDIA-Nemotron-3-Ultra-550B-A55B': 'nemotron-3-ultra' },
    async fetch() {
      pending ??= readMaze().catch(error => { pending = undefined; throw error; });
      return (await pending)[release];
    },
  };
}
