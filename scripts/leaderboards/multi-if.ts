// Multi-IF (Meta AI, arXiv 2410.15553), read from the official arXiv HTML paper (Tables 1 and 3).
// Keeps exact dated model snapshots from Table 3, all three turns (headline = 3-turn average accuracy in %),
// Turn 1 / Turn 2 / Turn 3 accuracy, and 3-turn average accuracy across all eight languages.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperTables } from '../lib/boards/arxiv-throttled.ts';
import { num } from '../lib/html.ts';

const PAPER = 'https://arxiv.org/abs/2410.15553';
const FEED = 'https://arxiv.org/html/2410.15553';

const pct = (v: number) => Math.round(v * 1000) / 10;

const LANG_KEYS = ['english', 'french', 'russian', 'hindi', 'italian', 'portuguese', 'spanish', 'chinese'] as const;

const board: Leaderboard = {
  benchmark: 'multi-if',
  url: PAPER,
  feed: FEED,
  static: 'paper',
  headline: 'Mean accuracy across all three turns and eight languages.',
  terms: 'Published paper results from Multi-IF (Meta AI, arXiv 2410.15553). The almanac credits and links the paper.',
  aliases: {
    'o1-preview-2024-09-12': 'o1-preview',
    'o1-mini-2024-09-12': 'o1-mini',
    'gpt-4-turbo-2024-04-09': 'gpt-4-turbo-apr-2024',
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'Llama 3.1 405B': 'llama-3-1-405b',
    'Llama 3.1 70B': 'llama-3-1-70b',
    'Llama 3.1 8B': 'llama-3-1-8b',
    'gemini-1.5-pro-0514': 'gemini-1-5-pro-may-2024',
    'gemini-1.5-flash-0514': 'gemini-1-5-flash-may-2024',
    'claude-3-5-sonnet-20240620': 'claude-3-5-sonnet',
    'claude-3-sonnet-20240229': 'claude-3-sonnet',
    'claude-3-haiku-20240307': 'claude-3-haiku',
    'Qwen-2.5 72B': 'qwen2-5-72b',
    'mistral-large-latest': 'mistral-large-2-jul-2024',
  },
  parts: {
    turn1: { name: 'Turn 1', group: 'Turn' },
    turn2: { name: 'Turn 2', group: 'Turn' },
    turn3: { name: 'Turn 3', group: 'Turn' },
    english: { name: 'English', group: 'Language' },
    french: { name: 'French', group: 'Language' },
    russian: { name: 'Russian', group: 'Language' },
    hindi: { name: 'Hindi', group: 'Language' },
    italian: { name: 'Italian', group: 'Language' },
    portuguese: { name: 'Portuguese', group: 'Language' },
    spanish: { name: 'Spanish', group: 'Language' },
    chinese: { name: 'Chinese', group: 'Language' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const allTables = await paperTables(FEED);

    const verTbl = allTables.find((t) => {
      const h = (t[0] ?? []).map((c) => c.text.toLowerCase());
      return h.includes('model name') && h.includes('version');
    });
    const versionMap = new Map<string, string>();
    if (verTbl) {
      for (const r of verTbl.slice(1)) {
        const shortName = r[0]?.text.trim() ?? '';
        const ver = r[1]?.text.trim() ?? '';
        if (shortName && ver) versionMap.set(shortName.toLowerCase(), ver);
      }
    }

    const t1 = allTables.find((t) => {
      const h = (t[0] ?? []).map((c) => c.text.toLowerCase());
      return h[0] === 'turn 1' && h[1] === 'average' && h.includes('english') && h.includes('chinese');
    });
    if (!t1 || t1.length < 30) throw new Error('Multi-IF Table 1 missing');

    const byModel = new Map<string, { display: string; turns: Record<number, { avg: number; langs: number[] }> }>();
    let curTurn = 0;
    for (const cells of t1) {
      const c0 = cells[0]?.text.trim() ?? '';
      const tm = c0.match(/^Turn\s+(\d)$/i);
      if (tm) {
        curTurn = Number(tm[1]);
        continue;
      }
      if (!curTurn || cells.length < 10) continue;
      const avg = num(cells[1]?.text);
      if (!c0 || avg == null) continue;
      const langs = LANG_KEYS.map((_, i) => num(cells[2 + i]?.text) ?? NaN);
      if (langs.some((v) => !Number.isFinite(v))) continue;
      const key = c0.toLowerCase();
      if (!byModel.has(key)) byModel.set(key, { display: versionMap.get(key) ?? c0, turns: {} });
      byModel.get(key)!.turns[curTurn] = { avg, langs };
    }

    const rows: LeaderboardRow[] = [];
    for (const entry of byModel.values()) {
      const d1 = entry.turns[1];
      const d2 = entry.turns[2];
      const d3 = entry.turns[3];
      if (!d1 || !d2 || !d3) continue;
      const meanAvg = (d1.avg + d2.avg + d3.avg) / 3;
      const metrics: Record<string, number> = {
        turn1: pct(d1.avg),
        turn2: pct(d2.avg),
        turn3: pct(d3.avg),
      };
      for (let i = 0; i < LANG_KEYS.length; i++) {
        metrics[LANG_KEYS[i]] = pct((d1.langs[i] + d2.langs[i] + d3.langs[i]) / 3);
      }
      rows.push({
        model: entry.display,
        score: pct(meanAvg),
        metrics,
      });
    }
    if (!rows.length) throw new Error('Multi-IF parsed 0 rows');
    return rows;
  },
};

export default board;
