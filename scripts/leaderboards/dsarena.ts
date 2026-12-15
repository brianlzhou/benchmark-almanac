import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2611.36888';

function check(ok: unknown, msg = 'DSArena paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function num(s: string): number {
  const t = s.trim();
  check(/^\d+(?:\.\d+)?$/.test(t), `DSArena unexpected number: ${s}`);
  return Number(t);
}

const board: Leaderboard = {
  benchmark: 'dsarena',
  static: 'paper',
  url: `${feed}#A3.T3`,
  feed,
  terms: PAPER_TERMS,
  headline: 'Overall Bradley-Terry rating across 2,038 randomized blind human preference votes from 779 users on end-to-end data science agent runs (Table 3), with 95% bootstrap confidence intervals.',
  stats: {
    battles: { name: 'Battles', unit: 'count' },
    wins: { name: 'Wins', unit: 'count', better: 'higher' },
    winRate: { name: 'Raw win rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('DSArena') && html.includes('2,038'));
    const f3 = /<figure\b[^>]*\bid="A3\.T3"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    const f4 = /<figure\b[^>]*\bid="A3\.T4"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(f3 && f4, 'DSArena Table 3 or 4 missing');
    const t3 = grid(flatPaperTables(f3[1])[0]);
    const t4 = grid(flatPaperTables(f4[1])[0]);
    check(t3.length === 13 && t3[0].length === 7, `DSArena Table 3 shape ${t3.length}x${t3[0]?.length}`);
    check(t4.length === 13 && t4[0].length === 4, `DSArena Table 4 shape ${t4.length}x${t4[0]?.length}`);
    check(t3[0].join('|') === 'Rank|Model-backed agent|Rating|95% Bootstrap CI|Battles|Wins|Win rate');
    check(t4[0].join('|') === 'Model|Reasoning level|Max tokens|Vision support');

    const cfg = new Map<string, { reasoning: string; vision: string }>();
    for (let i = 1; i < t4.length; i++) {
      cfg.set(t4[i][0].trim(), { reasoning: t4[i][1].trim(), vision: t4[i][3].trim() });
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < t3.length; i++) {
      const r = t3[i];
      check(Number(r[0].trim()) === i, `DSArena unexpected rank at row ${i}`);
      const model = r[1].trim();
      const score = num(r[2]);
      const ci = /^\[\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*\]$/.exec(r[3].trim());
      check(ci, `DSArena unexpected CI for ${model}: ${r[3]}`);
      const low = Number(ci[1]);
      const high = Number(ci[2]);
      check(low <= score && score <= high, `DSArena CI bounds mismatch for ${model}`);
      const battles = num(r[4]);
      const wins = num(r[5]);
      const wrMatch = /^(\d+(?:\.\d+)?)%$/.exec(r[6].trim());
      check(wrMatch, `DSArena unexpected win rate for ${model}: ${r[6]}`);
      const winRate = Number(wrMatch[1]);
      check(Math.abs(winRate - (wins / battles) * 100) <= 0.11, `DSArena win rate mismatch for ${model}`);

      const c = cfg.get(model);
      check(c, `DSArena missing Table 4 config for ${model}`);
      const settingParts: string[] = [];
      if (c.reasoning !== '—' && c.reasoning !== '-') settingParts.push(`${c.reasoning.toLowerCase()} reasoning`);
      if (c.vision !== 'Native') settingParts.push(`vision via ${c.vision.replace(/\s*\(tool\)$/i, '')}`);
      rows.push({
        model,
        ...(settingParts.length ? { setting: settingParts.join(', ') } : {}),
        score,
        low,
        high,
        metrics: { battles, wins, winRate },
      });
    }
    return checked(rows, 12);
  },
};

export default board;
