import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.15532';
const SOURCE_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const board: Leaderboard = {
  benchmark: 'eibench',
  static: 'paper',
  url: SOURCE_URL,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Weighted average anchor-based emotion-management score (%) under the Qwen3-Max user simulator from Table 4 of arXiv:2606.15532 (can be negative when outcomes fall below baseline anchors). Per-scene scores are in parts and DeepSeek-V4-Pro simulator average and Human Arena Elo are in stats.',
  headline: 'Weighted average emotion-management score under Qwen3-Max simulator (Table 4)',
  parts: {
    charm: { name: 'Charm', unit: '%', better: 'higher', note: 'Rapport-building scenes under Qwen3-Max simulator (Table 4)' },
    defense: { name: 'Defense', unit: '%', better: 'higher', note: 'Boundary-defense scenes under Qwen3-Max simulator (Table 4)' },
    repair: { name: 'Repair', unit: '%', better: 'higher', note: 'Trust-repair scenes under Qwen3-Max simulator (Table 4)' },
    support: { name: 'Support', unit: '%', better: 'higher', note: 'Emotional-support scenes under Qwen3-Max simulator (Table 4)' },
  },
  stats: {
    dsV4Avg: { name: 'DS-V4-Pro Simulator Avg', unit: '%', better: 'higher', note: 'Weighted average score under DeepSeek-V4-Pro simulator (Table 4)' },
    arenaElo: { name: 'Human Arena Elo', unit: 'elo', better: 'higher', note: 'Human preference Arena Elo reported in Table 4' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t4 = tables.find((t) => /Table\s*4\b/i.test(t.caption) && /EIBench leaderboard/i.test(t.caption));
    if (!t4) throw new Error('eibench: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(2)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const charm = firstNum(r[1]);
      const defense = firstNum(r[2]);
      const repair = firstNum(r[3]);
      const support = firstNum(r[4]);
      const avg = firstNum(r[5]);
      const dsAvg = firstNum(r[7]);
      const elo = firstNum(r[9]);
      if (avg === undefined) continue;

      const metrics: Record<string, number> = {};
      if (charm !== undefined) metrics.charm = round(charm);
      if (defense !== undefined) metrics.defense = round(defense);
      if (repair !== undefined) metrics.repair = round(repair);
      if (support !== undefined) metrics.support = round(support);
      if (dsAvg !== undefined) metrics.dsV4Avg = round(dsAvg);
      if (elo !== undefined) metrics.arenaElo = Math.round(elo);

      let model = guardSnapshot(raw);
      let setting: string | undefined;
      if (/^Grok-4\.20-Reasoning$/i.test(raw)) {
        model = 'Grok 4.20';
        setting = 'reasoning';
      } else if (/^Grok-4\.20$/i.test(raw)) {
        model = 'Grok 4.20';
        setting = 'non-reasoning';
      }

      rows.push({ model, setting, score: round(avg), metrics });
    }
    return rows;
  },
};

export default board;
