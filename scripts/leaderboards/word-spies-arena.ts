// Word Spies Arena (Daniel Luan).
// wordspies.com/robots.txt disallows /api/, so this importer reads the official CC BY 4.0 arena replay dataset on
// Hugging Face (daluan/word-spies-llm-benchmark v2/games.jsonl), which the author states is the exact data behind
// the public leaderboard. Fits the published Bradley-Terry Elo rating from single-model team games (5 virtual wins
// and 5 virtual losses against a fixed 1500 anchor per model/thinking variant, Elo = 1500 + 400 * log10(strength)).
// Consumer coding tool gateways (router/cc, router/cx, router/ag) are recorded as harnesses under harnesses: 'system'.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://wordspies.com/arena';
const FEED = 'https://huggingface.co/datasets/daluan/word-spies-llm-benchmark/resolve/main/v2/games.jsonl';

interface GameLine {
  winnerTeam?: number;
  startedAt?: string;
  endedAt?: string;
  config?: string;
}

interface Player {
  team?: number;
  kind?: string;
  agent?: { modelId?: string; thinking?: boolean };
}

function parseEntry(modelId: string, thinking: boolean): { model: string; harness?: string; setting?: string } {
  let raw = modelId.trim();
  let harness: string | undefined;
  if (raw.startsWith('router/cc/')) { harness = 'Claude Code'; raw = raw.slice(10); }
  else if (raw.startsWith('router/cx/')) { harness = 'Codex'; raw = raw.slice(10); }
  else if (raw.startsWith('router/ag/')) { harness = 'Antigravity'; raw = raw.slice(10); }
  else if (raw.startsWith('router/fb/')) { raw = raw.slice(10); }
  else if (raw.startsWith('local/')) { raw = raw.slice(6); }

  // Strip provider / Bedrock routing prefixes while preserving family names for DeepSeek and Amazon Nova
  raw = raw
    .replace(/^deepseek\./i, 'deepseek-')
    .replace(/^amazon\./i, 'amazon-')
    .replace(/^(?:us\.anthropic|anthropic|openai|zai|moonshotai|mistral|qwen|minimax|us\.meta)\./i, '')
    .replace(/-v\d+:\d+$/i, '')
    .replace(/-v1$/i, '')
    .replace(/:(\d+(?:\.\d+)?b)$/i, '-$1')
    .replace(/-1:0$/i, '');

  let effort: string | undefined;
  const parenEffort = raw.match(/\((low|medium|high|xhigh|max)\)$/i);
  if (parenEffort) {
    effort = parenEffort[1].toLowerCase();
    raw = raw.slice(0, parenEffort.index).trim();
  } else if (/-high$/i.test(raw)) {
    effort = 'high';
    raw = raw.replace(/-high$/i, '');
  }

  const settingParts: string[] = [];
  if (thinking) settingParts.push(effort ? `thinking (${effort})` : 'thinking');
  else settingParts.push('no thinking');

  return { model: raw, harness, setting: settingParts.join(', ') };
}

const board: Leaderboard = {
  benchmark: 'word-spies-arena',
  harnesses: 'system',
  url: PAGE,
  feed: FEED,
  terms: 'The Word Spies arena replay dataset on Hugging Face is licensed CC BY 4.0 with attribution to Word Spies (wordspies.com); wordspies.com /api/ is not accessed.',
  headline: 'Bradley-Terry Elo fitted from the official CC BY 4.0 Word Spies arena dataset (single-model teams with 5 virtual wins and 5 virtual losses against a 1500 anchor).',
  aliases: {
    'mistral-large-3-675b-instruct': 'mistral-large-3',
  },
  stats: {
    winRate: { name: 'Win rate', unit: '%', better: 'higher' },
    games: { name: 'Rated games', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const body = await fetchText(FEED, {}, 3, 90_000);
    const lines = body.trim().split('\n').filter(Boolean);
    const stats = new Map<string, { modelId: string; thinking: boolean; wins: number; games: number; lastDate: string }>();
    const matches = new Map<string, Map<string, number>>();

    const teamKey = (players: Player[], team: number): { key: string; modelId: string; thinking: boolean } | null => {
      const ps = players.filter((p) => p.team === team);
      if (!ps.length || ps.some((p) => p.kind !== 'ai' || !p.agent?.modelId)) return null;
      const keys = new Set(ps.map((p) => `${p.agent!.modelId}|${p.agent!.thinking ? 1 : 0}`));
      if (keys.size !== 1) return null;
      const first = ps[0].agent!;
      return { key: [...keys][0], modelId: first.modelId!, thinking: Boolean(first.thinking) };
    };

    for (const line of lines) {
      const g = JSON.parse(line) as GameLine;
      if (g.winnerTeam !== 0 && g.winnerTeam !== 1) continue;
      if (!g.config) continue;
      const cfg = JSON.parse(g.config) as { players?: Player[] };
      const t0 = teamKey(cfg.players ?? [], 0);
      const t1 = teamKey(cfg.players ?? [], 1);
      if (!t0 || !t1 || t0.key === t1.key) continue;
      const dt = (g.endedAt || g.startedAt || '').slice(0, 10);
      for (const t of [t0, t1]) {
        let s = stats.get(t.key);
        if (!s) {
          s = { modelId: t.modelId, thinking: t.thinking, wins: 0, games: 0, lastDate: '' };
          stats.set(t.key, s);
          matches.set(t.key, new Map());
        }
        s.games += 1;
        if (/^\d{4}-\d{2}-\d{2}$/.test(dt) && dt > s.lastDate) s.lastDate = dt;
      }
      const winner = g.winnerTeam === 0 ? t0.key : t1.key;
      const loser = g.winnerTeam === 0 ? t1.key : t0.key;
      stats.get(winner)!.wins += 1;
      matches.get(winner)!.set(loser, (matches.get(winner)!.get(loser) ?? 0) + 1);
      matches.get(loser)!.set(winner, (matches.get(loser)!.get(winner) ?? 0) + 1);
    }

    const keys = [...stats.keys()];
    if (keys.length < 15) throw new Error(`Word Spies Arena: expected at least 15 rated configs, got ${keys.length}`);

    // Minorization-Maximization Bradley-Terry fit with 5 virtual wins and 5 virtual losses vs 1500 anchor (s = 1)
    const strength = new Map(keys.map((k) => [k, 1.0]));
    for (let iter = 0; iter < 200; iter++) {
      for (const i of keys) {
        const wi = stats.get(i)!.wins + 5;
        const si = strength.get(i)!;
        let denom = 10 / (si + 1);
        for (const [j, nij] of matches.get(i)!) denom += nij / (si + strength.get(j)!);
        strength.set(i, wi / denom);
      }
    }

    // Deduplicate only if two raw IDs collapse to identical (model, harness, setting), keeping higher game count
    const byIdentity = new Map<string, { row: LeaderboardRow; games: number }>();
    for (const k of keys) {
      const s = stats.get(k)!;
      const parsed = parseEntry(s.modelId, s.thinking);
      const elo = Math.round(1500 + 400 * Math.log10(strength.get(k)!));
      const winRate = Math.round((1000 * s.wins) / s.games) / 10;
      const id = `${parsed.model}|${parsed.harness ?? ''}|${parsed.setting ?? ''}`;
      const prev = byIdentity.get(id);
      if (prev && prev.games >= s.games) continue;
      byIdentity.set(id, {
        games: s.games,
        row: {
          model: parsed.model,
          ...(parsed.harness ? { harness: parsed.harness } : {}),
          ...(parsed.setting ? { setting: parsed.setting } : {}),
          score: elo,
          ...(s.lastDate ? { date: s.lastDate } : {}),
          metrics: { winRate, games: s.games },
        },
      });
    }
    return [...byIdentity.values()].map((v) => v.row);
  },
};

export default board;
