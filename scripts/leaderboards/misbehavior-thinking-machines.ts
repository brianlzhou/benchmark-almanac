// Thinking Machines Misbehavior (Internal): alignment tables from the Inkling 2 Small and Inkling 2 Mini posts (lower is better).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { TM_TERMS } from '../lib/boards/lb-ps-tm.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';

const PAGE = 'https://thinkingmachines.ai/news/inkling-2-small/';

export const ALIGNMENT_STATS = {
  activeParams: { name: 'Active parameters', unit: 'billions' },
};

// Match the alignment reader's first result per name. Only join the same page's
// activated/total pair when the entire model label matches, including the snapshot.
export async function alignmentRows(rowPrefix: string): Promise<LeaderboardRow[]> {
  const byModel = new Map<string, LeaderboardRow>();
  for (const url of [PAGE, 'https://thinkingmachines.ai/news/inkling-2-mini/']) {
    const all = tables(await fetchText(url));
    const sizes = new Map<string, { active: number; total: number }>();
    for (const t of all) {
      const pair = t.find((r) => /^Params \(B\)\s*activated\s*\/\s*total$/.test(r[0]?.text));
      if (!pair) continue;
      const names = t.find((r) => r.length === pair.length && r[0]?.text === '' && r[1]?.text.startsWith('Inkling '));
      if (!names) continue;
      for (let i = 1; i < pair.length; i++) {
        const label = names[i].text;
        const match = pair[i].text.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
        if (!label || /^[–—-]$/.test(pair[i].text)) continue;
        if (!match) throw new Error('Unrecognized Inkling parameter counts for ' + label);
        const active = Number(match[1]);
        const total = Number(match[2]);
        const existing = sizes.get(label);
        if (!(active > 0 && active <= total && Number.isFinite(total)) ||
            (existing && (active !== existing.active || total !== existing.total))) {
          throw new Error('Conflicting Inkling parameter counts for ' + label);
        }
        sizes.set(label, { active, total });
      }
    }
    if (sizes.size === 0) throw new Error('Missing Inkling parameter table');
    for (const t of all) {
      const target = t.find((r) => r[0]?.text.startsWith(rowPrefix));
      if (!target) continue;
      const header = t.find((r) => r.length === target.length && (r[0]?.text === 'Alignment' || r[0]?.text === ''));
      if (!header) continue;
      for (let i = 1; i < target.length; i++) {
        const model = header[i]?.text.trim();
        const score = num(target[i]?.text);
        if (!model || score === undefined || byModel.has(model)) continue;
        const size = sizes.get(model);
        byModel.set(model, { model, score, ...(size ? { params: size.total, metrics: { activeParams: size.active } } : {}) });
      }
    }
  }
  if (!byModel.size) throw new Error('Thinking Machines row missing: ' + rowPrefix);
  return [...byModel.values()];
}

const board: Leaderboard = {
  benchmark: 'misbehavior-thinking-machines',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} and https://thinkingmachines.ai/news/inkling-2-mini/ (Alignment tables)`,
  terms: TM_TERMS,
  stats: ALIGNMENT_STATS,
  fetch: () => alignmentRows('Misbehavior (Internal)'),
};

export default board;
