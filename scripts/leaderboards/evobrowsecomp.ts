import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.13120';
const SOURCE_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

function t7Key(name: string): string {
  return name.toLowerCase().replace(/-a3b$/, '').replace(/-2507$/, '').trim();
}

const board: Leaderboard = {
  benchmark: 'evobrowsecomp',
  static: 'paper',
  url: SOURCE_URL,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Unweighted mean accuracy (%) across EvoBrowseComp-EN (400 questions) and EvoBrowseComp-ZH (400 questions) with web tools from Table 3 of arXiv:2606.13120. No-tools accuracies (Table 3) and average search tool calls (Table 7) are in stats.',
  headline: 'Mean tool-augmented accuracy across English and Chinese splits (Table 3)',
  parts: {
    english: { name: 'English (w/ tools)', unit: '%', better: 'higher', note: 'Accuracy on 400 English questions with search and visit tools (Table 3)' },
    chinese: { name: 'Chinese (w/ tools)', unit: '%', better: 'higher', note: 'Accuracy on 400 Chinese questions with search and visit tools (Table 3)' },
  },
  stats: {
    enNoTools: { name: 'English (w/o tools)', unit: '%', better: 'higher', note: 'Closed-book English accuracy without web tools (Table 3)' },
    zhNoTools: { name: 'Chinese (w/o tools)', unit: '%', better: 'higher', note: 'Closed-book Chinese accuracy without web tools (Table 3)' },
    enSearchCalls: { name: 'EN Search Calls', unit: 'count', better: 'lower', note: 'Average search tool calls per English question (Table 7)' },
    zhSearchCalls: { name: 'ZH Search Calls', unit: 'count', better: 'lower', note: 'Average search tool calls per Chinese question (Table 7)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t3 = tables.find((t) => /Table\s*3\b/i.test(t.caption) && /EvoBrowseComp/i.test(t.caption));
    if (!t3) throw new Error('evobrowsecomp: Table 3 not found');

    const t7 = tables.find((t) => /Table\s*7\b/i.test(t.caption) && /tool calls/i.test(t.caption));
    const callMap = new Map<string, { en?: number; zh?: number }>();
    if (t7) {
      for (const r of t7.rows.slice(2)) {
        const name = r[0]?.trim() ?? '';
        const en = firstNum(r[1]);
        const zh = firstNum(r[3]);
        if (name) callMap.set(t7Key(name), { en, zh });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(2)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const enT = firstNum(r[1]);
      const enN = firstNum(r[2]);
      const zhT = firstNum(r[3]);
      const zhN = firstNum(r[4]);
      if (enT === undefined || zhT === undefined) continue;

      const metrics: Record<string, number> = {
        english: round(enT),
        chinese: round(zhT),
      };
      if (enN !== undefined) metrics.enNoTools = round(enN);
      if (zhN !== undefined) metrics.zhNoTools = round(zhN);
      const calls = callMap.get(t7Key(raw));
      if (calls?.en !== undefined) metrics.enSearchCalls = round(calls.en, 1);
      if (calls?.zh !== undefined) metrics.zhSearchCalls = round(calls.zh, 1);

      let model = guardSnapshot(raw);
      let setting: string | undefined;
      if (/-FP8$/i.test(raw)) {
        model = guardSnapshot(raw.replace(/-FP8$/i, ''));
        setting = 'FP8';
      }

      rows.push({
        model,
        setting,
        score: round((enT + zhT) / 2),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
