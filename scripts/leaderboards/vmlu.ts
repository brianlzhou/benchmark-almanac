// VMLU: Vietnamese Multitask Language Understanding benchmark across 58 subjects.
// Reads both the from-scratch and fine-tuned/distilled leaderboard tables on vmlu.ai/leaderboard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://vmlu.ai/leaderboard';

/** Converts VMLU dates formatted as DD/MM/YYYY to ISO YYYY-MM-DD. */
function parseDmy(s: string | undefined): string | undefined {
  const m = s?.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : undefined;
}

const board: Leaderboard = {
  benchmark: 'vmlu',
  url: PAGE,
  feed: PAGE,
  terms: 'Published publicly by Zalo AI and JAIST on vmlu.ai with no robots.txt restrictions.',
  aliases: {
    'Llama-2-7b-hf': 'llama-2-7b',
  },
  parts: {
    stem: { name: 'STEM', group: 'Domain', unit: '%' },
    socialScience: { name: 'Social Science', group: 'Domain', unit: '%' },
    humanities: { name: 'Humanities', group: 'Domain', unit: '%' },
    others: { name: 'Others', group: 'Domain', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const allTables = tables(html).filter((t) => t[0]?.some((c) => /^avg$/i.test(c.text)) && t[0]?.some((c) => /^stem$/i.test(c.text)));
    if (!allTables.length) throw new Error('VMLU leaderboard tables missing');

    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const table of allTables) {
      const head = table[0].map((c) => c.text.toLowerCase());
      const mCol = head.findIndex((h) => h === 'model');
      const crCol = head.findIndex((h) => h === 'creator');
      const acCol = head.findIndex((h) => h === 'access');
      const dtCol = head.findIndex((h) => h.includes('date'));
      const stCol = head.findIndex((h) => h === 'stem');
      const ssCol = head.findIndex((h) => h.includes('social'));
      const huCol = head.findIndex((h) => h.includes('humanities'));
      const otCol = head.findIndex((h) => h === 'others');
      const avCol = head.findIndex((h) => h === 'avg');
      if (mCol < 0 || avCol < 0) continue;

      for (const r of table.slice(1)) {
        const rawModel = r[mCol]?.text.trim();
        const score = num(r[avCol]?.text);
        if (!rawModel || score === undefined) continue;
        // Guard undated multi-snapshot frontier models (e.g. GPT-4, ChatGPT)
        const model = guardFrontierSnapshot(rawModel);
        if (seen.has(model)) continue;
        seen.add(model);

        const metrics: Record<string, number> = {};
        const add = (k: string, idx: number) => {
          if (idx < 0) return;
          const v = num(r[idx]?.text);
          if (v !== undefined) metrics[k] = v;
        };
        add('stem', stCol);
        add('socialScience', ssCol);
        add('humanities', huCol);
        add('others', otCol);

        const access = acCol >= 0 ? r[acCol]?.text.trim().toLowerCase() : '';
        rows.push({
          model,
          score,
          date: dtCol >= 0 ? parseDmy(r[dtCol]?.text) : undefined,
          submitter: crCol >= 0 ? r[crCol]?.text.trim() || undefined : undefined,
          open: access === 'weight' ? true : access === 'api' || access === 'private' ? false : undefined,
          metrics: Object.keys(metrics).length ? metrics : undefined,
        });
      }
    }
    return checkedRows(rows, 50, 'VMLU');
  },
};

export default board;
