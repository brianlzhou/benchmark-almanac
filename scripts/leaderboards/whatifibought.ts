// WhatIfIBought Arena: live crypto paper-trading arena where LLM agents trade live markets with virtual money.
// Reads the public arena JSON endpoint; each row represents an individual trader account and market configuration.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://wtfibought.com/arena';
const FEED = 'https://wtfibought.com/api/ai/trader/arena';

interface Trader {
  id: number;
  name?: string;
  model?: string | null;
  symbols?: string;
  intervalCode?: string;
  roundNo?: number;
  equity?: number;
  pnlPct?: number;
}

const board: Leaderboard = {
  benchmark: 'whatifibought',
  url: PAGE,
  feed: FEED,
  terms: 'AGPL-3.0 open-source project; public arena standings JSON endpoint imported with credit and link.',
  harnesses: 'system',
  aliases: {
    'gemini-3.5-flash-free': 'gemini-3-5-flash',
    'qwen3.8-flash-free': 'qwen3-8-flash',
  },
  stats: {
    equity: { name: 'Virtual account equity', unit: 'usd', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const payload = await fetchJson<{ code?: number; data?: Trader[] }>(FEED);
    if (payload.code !== 0 || !Array.isArray(payload.data)) throw new Error('WhatIfIBought API error');
    const rows: LeaderboardRow[] = [];
    for (const t of payload.data) {
      if (typeof t.pnlPct !== 'number' || !Number.isFinite(t.pnlPct)) continue;
      const rawModel = t.model?.trim();
      const model = rawModel || t.name?.trim() || `trader-${t.id}`;
      const setting = [t.symbols, t.intervalCode, t.roundNo != null ? `round ${t.roundNo}` : ''].filter(Boolean).join(', ') || undefined;
      const metrics: Record<string, number> = {};
      if (typeof t.equity === 'number' && Number.isFinite(t.equity)) metrics.equity = Number(t.equity.toFixed(2));
      rows.push({
        model,
        harness: t.name?.trim() ? `${t.name.trim()} (#${t.id})` : `trader #${t.id}`,
        setting,
        score: Number(t.pnlPct.toFixed(2)),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`WhatIfIBought: only ${rows.length} rows`);
    return rows;
  },
};

export default board;
