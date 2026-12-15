import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.30241';

const MODEL_MAP: Record<string, string> = {
  'ministral-8b': 'Ministral-8B-Instruct-2410',
  'eurollm-9b': 'EuroLLM-9B-Instruct-2512',
  'eurollm-22b': 'EuroLLM-22B-Instruct-2512',
  'gpt-5-nano': 'gpt-5-nano-2025-08-07',
};

const board: Leaderboard = {
  benchmark: 'communityfact',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 2 overall macro-F1 (%) on the temporally held-out CommunityFact test split across five languages and two domains under closed-input, thinking, and web-search inference settings.',
  aliases: {
    'Ministral-8B-Instruct-2410': 'ministral-8b',
  },
  parts: {
    polEn: { name: 'Politics EN', group: 'Politics', unit: '%', better: 'higher' },
    polEs: { name: 'Politics ES', group: 'Politics', unit: '%', better: 'higher' },
    polFr: { name: 'Politics FR', group: 'Politics', unit: '%', better: 'higher' },
    polJa: { name: 'Politics JA', group: 'Politics', unit: '%', better: 'higher' },
    polPt: { name: 'Politics PT', group: 'Politics', unit: '%', better: 'higher' },
    finEn: { name: 'Finance EN', group: 'Finance', unit: '%', better: 'higher' },
    finEs: { name: 'Finance ES', group: 'Finance', unit: '%', better: 'higher' },
    finFr: { name: 'Finance FR', group: 'Finance', unit: '%', better: 'higher' },
    finJa: { name: 'Finance JA', group: 'Finance', unit: '%', better: 'higher' },
    finPt: { name: 'Finance PT', group: 'Finance', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /^Table\s*2\b/i.test(t.caption.trim()));
    if (!t2) throw new Error('communityfact: Table 2 not found');

    const out: LeaderboardRow[] = [];
    let currentModel = '';
    for (const r of t2.rows.slice(2)) {
      const label = (r[1] ?? '').trim();
      const score = firstNum(r[13]);
      if (!label || score === undefined) continue;

      let setting: string | undefined;
      if (label.startsWith('+')) {
        if (!currentModel) continue;
        const mode = label.slice(1).trim().toLowerCase();
        setting = mode === 'thinking' ? 'thinking' : mode === 'web-search' ? 'web-search' : mode;
      } else {
        currentModel = guardSnapshot(MODEL_MAP[label.toLowerCase()] ?? label);
      }

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['polEn', 2], ['polEs', 3], ['polFr', 4], ['polJa', 5], ['polPt', 6],
        ['finEn', 8], ['finEs', 9], ['finFr', 10], ['finJa', 11], ['finPt', 12],
      ];
      for (const [k, ci] of cols) {
        const v = firstNum(r[ci]);
        if (v !== undefined) metrics[k] = v;
      }

      out.push({
        model: currentModel,
        ...(setting ? { setting } : {}),
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
