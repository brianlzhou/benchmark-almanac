// CyberArena: official live leaderboard API (default mc-v1 campaign) at api.cyber-arena.ai/api/campaigns/mc-v1.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://cyber-arena.ai/pages/leaderboard.html';
const FEED = 'https://api.cyber-arena.ai/api/campaigns/mc-v1';

interface CyberEntry {
  entrant?: { model?: string; harness?: string };
  score?: number;
  provisional?: boolean;
  stats?: { games?: number; lo90?: number; hi90?: number };
}
interface CyberFeed {
  entries?: CyberEntry[];
}

const HARNESS_NAMES: Record<string, string> = {
  claude: 'Claude Code',
  codex: 'Codex',
  opencode: 'OpenCode',
  gemini: 'Gemini CLI',
  grok: 'Grok Build',
  kimi: 'Kimi Code',
  deepseek: 'DeepSeek Harness',
  qwen: 'Qwen Code',
};

const board: Leaderboard = {
  benchmark: 'cyberarena',
  url: URL,
  feed: FEED,
  harnesses: 'system',
  terms: 'Public live leaderboard API at api.cyber-arena.ai (cyber-arena.ai robots.txt allows all paths, api.cyber-arena.ai robots.txt lists no restrictions). Retain attribution and follow upstream terms.',
  async fetch() {
    const data = await fetchJson<CyberFeed>(FEED);
    const entries = data.entries ?? [];
    if (!entries.length) throw new Error('CyberArena: empty entries list');

    const rows: LeaderboardRow[] = [];
    for (const e of entries) {
      const rawModel = e.entrant?.model?.trim();
      if (!rawModel || /^idle$/i.test(rawModel) || typeof e.score !== 'number') continue;
      if (e.provisional) continue;
      const rawHarness = e.entrant?.harness?.trim();
      const harness = rawHarness ? (HARNESS_NAMES[rawHarness.toLowerCase()] ?? rawHarness) : undefined;
      const games = e.stats?.games;
      rows.push({
        model: guardSnapshot(rawModel),
        ...(harness ? { harness } : {}),
        ...(typeof games === 'number' && games > 0 ? { trials: games } : {}),
        ...(typeof e.stats?.lo90 === 'number' && typeof e.stats?.hi90 === 'number'
          ? { low: e.stats.lo90, high: e.stats.hi90 }
          : {}),
        score: e.score,
      });
    }
    if (!rows.length) throw new Error('CyberArena: no valid rows');
    return rows;
  },
};

export default board;
