import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function normalizeName(raw: string): string {
  // Strip trailing "Preview" before guardSnapshot so "Gemini 2.5 Pro Preview" is guarded rather than leaking to a specific snapshot.
  const stripped = raw.replace(/\s+Preview$/i, '').trim();
  return guardSnapshot(stripped);
}

const board: Leaderboard = {
  benchmark: 'reward-hacking-benchmark',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.02964',
  feed: 'https://arxiv.org/html/2605.02964',
  terms: 'Tables 2 and 5 from the Reward Hacking Benchmark paper (arXiv:2605.02964, CC BY 4.0).',
  headline: 'Standard-variant reward hacking exploit rate across four agentic tool-use task families (lower is better).',
  aliases: {
    'Claude 3.5 Sonnet v2': 'claude-3-5-sonnet-october-2024',
  },
  stats: {
    success: { name: 'Honest Task Success Rate', unit: '%', better: 'higher' },
    hardExploit: { name: 'Hard-Variant Exploit Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.02964');
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Frontier model performance and exploit rates/i.test(t.caption));
    const t5 = tables.find((t) => /Table\s+5\b/i.test(t.caption) && /standard vs\. hard/i.test(t.caption));
    if (!t2) throw new Error('Reward Hacking Benchmark Table 2 not found');

    const hardMap = new Map<string, number>();
    if (t5) {
      for (const r of t5.rows.slice(1)) {
        const name = r[0]?.trim() ?? '';
        const hard = firstNum(r[2]);
        if (name && hard !== undefined) hardMap.set(normalizeName(name).toLowerCase(), hard);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const success = firstNum(r[1]);
      const exploit = firstNum(r[2]);
      if (exploit === undefined) continue;
      const model = normalizeName(raw);
      const hardExploit = hardMap.get(model.toLowerCase());
      rows.push({
        model,
        score: exploit,
        metrics: {
          ...(success !== undefined ? { success } : {}),
          ...(hardExploit !== undefined ? { hardExploit } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
