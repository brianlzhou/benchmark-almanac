import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const answerKinds = {
  allocation: 'allocation', classification: 'classification', matching: 'matching', orderedSteps: 'ordered steps',
  ranking: 'ranking', route: 'route', schedule: 'schedule', selection: 'selection',
};

const board: Leaderboard = {
  benchmark: 'banglaplan',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.19704',
  feed: 'https://arxiv.org/html/2610.19704',
  terms: 'Tables 2 and 7 from the BanglaPLAN paper (arXiv:2610.19704, CC BY 4.0).',
  headline: 'Zero-shot exact-match accuracy across all 1,000 Bangla constraint-based planning instances.',
  parts: Object.fromEntries(Object.entries(answerKinds).map(([key, name]) =>
    [key, { name, unit: '%', group: 'Answer kind', note: 'Exact match with Bangla prompts (Table 7).' }])),
  stats: {
    plan: { name: 'Feasible Plan Accuracy', unit: '%' },
    flag: { name: 'Infeasible Flag Accuracy', unit: '%' },
    formatErr: { name: 'Format Error Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.19704');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /1,000\s+BanglaPLAN/i.test(t.caption));
    if (!tbl) throw new Error('BanglaPLAN Table 2 not found');
    const detail = tables.find((t) => /^Table 7: Exact match .*by answer kind \(bn\)/.test(t.caption));
    if (!detail) throw new Error('BanglaPLAN Table 7 not found');
    const [headers, ...slices] = detail.rows;
    if (headers[1] !== 'n' || new Set(headers.slice(2)).size !== 11 || headers.length !== 13)
      throw new Error('Unexpected BanglaPLAN answer-kind headers');
    const byKind = Object.entries(answerKinds).map(([key, name]) => {
      const found = slices.filter((s) => s[0] === name);
      if (found.length !== 1 || found[0].length !== headers.length) throw new Error('Missing answer kind ' + name);
      return [key, found[0]] as const;
    });
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /always|infeasible|frontier|qwen3\.5,\s*four|bangla-adapted|other open/i.test(raw) || isRefRow(raw)) continue;
      const em = firstNum(r[1]);
      const fmt = firstNum(r[3]);
      const plan = firstNum(r[4]);
      const flag = firstNum(r[8]);
      if (em === undefined || plan === undefined || flag === undefined) continue;
      // Table 7 distinguishes the thinking run by the same suffix as Table 2.
      const column = headers.indexOf(raw);
      if (column < 2) throw new Error('Unmatched BanglaPLAN model ' + raw);
      const answerScores = Object.fromEntries(byKind.map(([key, slice]) => {
        const value = slice[column];
        if (!/^\d+(?:\.\d+)?$/.test(value) || Number(value) > 100)
          throw new Error('Invalid BanglaPLAN percentage for ' + raw + ' / ' + key);
        return [key, Number(value)];
      }));
      let model = raw;
      let setting: string | undefined;
      if (/\(think\)/i.test(raw)) {
        model = raw.replace(/\s*\(think\)/i, '').trim();
        setting = 'Thinking';
      }
      rows.push({
        model: guardSnapshot(model),
        ...(setting ? { setting } : {}),
        score: em,
        metrics: {
          ...answerScores,
          plan,
          flag,
          ...(fmt !== undefined ? { formatErr: fmt } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
