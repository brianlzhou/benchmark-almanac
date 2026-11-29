// Meeseeks multi-turn instruction-following results from Tables 2, 3, and 4 of arXiv:2504.21625.
// Headline is the 16-20 turn average utility rate (fraction scaled to 0 to 100%), with earlier 5-turn
// windows in parts and key individual turns (1, 5, 10, 20) from Tables 3 and 4 in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const PAPER = 'https://arxiv.org/abs/2504.21625';
const HTML = 'https://arxiv.org/html/2504.21625';

function fracPct(s: string): number {
  const clean = s.replace(/[†*]/g, '').trim();
  if (!/^(?:\d*\.\d+|\d+)$/.test(clean)) throw new Error(`Unexpected Meeseeks number: ${s}`);
  return Math.round(Number(clean) * 1000) / 10;
}

function cleanName(raw: string): string {
  return raw
    .replace(/^(?:zai-org|google|openai|deepseek-ai|bytedance|moonshotai|qwen)\//i, '')
    .replace(/[*†]/g, '')
    .trim();
}

function normKey(s: string): string {
  return cleanName(s).toLowerCase().replace(/[^a-z0-9]+/g, '');
}

const board: Leaderboard = {
  benchmark: 'meeseeks',
  static: 'paper',
  url: PAPER,
  feed: `${HTML} (Tables 2, 3, and 4)`,
  terms: PAPER_TERMS,
  parts: {
    turns1to5: { name: 'Turns 1 to 5 average', group: 'Turn window' },
    turns6to10: { name: 'Turns 6 to 10 average', group: 'Turn window' },
    turns11to15: { name: 'Turns 11 to 15 average', group: 'Turn window' },
  },
  stats: {
    turn1: { name: 'Turn 1 utility rate', unit: '%', better: 'higher' },
    turn5: { name: 'Turn 5 utility rate', unit: '%', better: 'higher' },
    turn10: { name: 'Turn 10 utility rate', unit: '%', better: 'higher' },
    turn20: { name: 'Turn 20 utility rate', unit: '%', better: 'higher' },
  },
  aliases: {
    'GPT 4.1': 'gpt-4-1',
    'Gemini 2.5 Flash': 'gemini-2-5-flash-jun-2025',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(HTML);
    const tables = flatPaperTables(html).map(grid);
    const tAvg = tables.find((g) => g[0]?.[1] === '1-5 avg' && g[0]?.[4] === '16-20 avg');
    const t1 = tables.find((g) => g[0]?.[1] === '1' && g[0]?.[10] === '10');
    const t2 = tables.find((g) => g[0]?.[1] === '11' && g[0]?.[10] === '20');
    if (!tAvg || !t1 || !t2) throw new Error('Meeseeks result tables not found');

    const byKey1 = new Map(t1.slice(1).map((r) => [normKey(r[0]), r]));
    const byKey2 = new Map(t2.slice(1).map((r) => [normKey(r[0]), r]));

    const rows: LeaderboardRow[] = [];
    for (const r of tAvg.slice(1)) {
      if (r.length < 5 || !r[0]) continue;
      let model = cleanName(r[0]);
      let setting: string | undefined;
      if (/\(high\)$/i.test(model)) {
        model = model.replace(/\s*\(high\)$/i, '').trim();
        setting = 'High reasoning';
      } else if (/\s+Thinking$/i.test(model)) {
        model = model.replace(/\s+Thinking$/i, '').trim();
        setting = 'Thinking';
      } else if (/-think$/i.test(model)) {
        model = model.replace(/-think$/i, '').trim();
        setting = 'Thinking';
      }
      const k = normKey(r[0]);
      const r1 = byKey1.get(k);
      const r2 = byKey2.get(k);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: fracPct(r[4]),
        metrics: {
          turns1to5: fracPct(r[1]),
          turns6to10: fracPct(r[2]),
          turns11to15: fracPct(r[3]),
          ...(r1 ? { turn1: fracPct(r1[1]), turn5: fracPct(r1[5]), turn10: fracPct(r1[10]) } : {}),
          ...(r2 ? { turn20: fracPct(r2[10]) } : {}),
        },
      });
    }
    return checked(rows, 15);
  },
};
export default board;
