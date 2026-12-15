// RTSGameBench evaluates multimodal agents on full-game and mini-game real-time strategy scenarios in Beyond All Reason.
// Table 3 (12 full-game matchups) is the headline, with Table 4 (15 mini-game scenarios) mean win rate in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2606.18950';

const cleanName = (s: string) => s.replace(/\s*\([^)]*\)\s*/g, '').replace(/\s+/g, ' ').trim();

interface ParsedEntry {
  model: string;
  harness: string;
  score: number;
}

function parseTable(t: string[][]): ParsedEntry[] {
  const out: ParsedEntry[] = [];
  let mode: 'agent' | 'backbone' | null = null;
  for (const r of t.slice(2)) {
    const label = (r[0] ?? '').trim();
    if (!label) continue;
    if (/^Agent Comparison/i.test(label)) { mode = 'agent'; continue; }
    if (/^VLM Backbone Comparison/i.test(label)) { mode = 'backbone'; continue; }
    if (/^Human/i.test(label)) continue;
    if (mode === 'agent' && /^RTSGameAgent/i.test(label)) continue;

    const vals = r.slice(1).map(num);
    if (vals.some((v) => v === undefined)) continue;
    const mean = Math.round(((vals as number[]).reduce((a, b) => a + b, 0) / vals.length) * 1000) / 1000;
    if (mode === 'agent') {
      out.push({ model: 'Gemini-3.7-Flash', harness: cleanName(label), score: mean });
    } else if (mode === 'backbone') {
      out.push({ model: cleanName(label), harness: 'RTSGameAgent', score: mean });
    }
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'rtsgamebench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.18950',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2606.18950 with robots.txt allowing HTML access.',
  harnesses: 'system',
  reference: ['RTSGameAgent'],
  headline: 'Mean win rate (0 to 1) across 12 full-game matchups from Table 3, with 15 mini-game scenarios mean win rate from Table 4 in stats.',
  stats: {
    miniGame: { name: 'Mini-game mean win rate (15 scenarios)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatInlinePaperTables(html);
    const fullTable = tables.find((tbl) => tbl[0]?.includes('Duel (1v1)') && tbl[0]?.includes('Free-for-All (1v1v1v1)'));
    const miniTable = tables.find((tbl) => tbl[0]?.includes('TCP') && tbl[0]?.includes('AWD'));
    if (!fullTable || !miniTable) throw new Error('RTSGameBench Tables 3 and 4 not found');

    const fullEntries = parseTable(fullTable);
    const miniMap = new Map(parseTable(miniTable).map((e) => [e.model + '|' + e.harness, e.score]));
    const rows: LeaderboardRow[] = fullEntries.map((e) => {
      const mini = miniMap.get(e.model + '|' + e.harness);
      return {
        model: e.model,
        harness: e.harness,
        score: e.score,
        ...(mini !== undefined ? { metrics: { miniGame: mini } } : {}),
      };
    });
    return checked(rows);
  },
};

export default board;
