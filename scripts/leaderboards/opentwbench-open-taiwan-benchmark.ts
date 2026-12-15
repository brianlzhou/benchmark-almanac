import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Mistral-Large-675B': 'Mistral Large 3',
  'Nemotron-Super-120B': 'Nemotron-3-Super-120B-A12B',
};

const board: Leaderboard = {
  benchmark: 'opentwbench-open-taiwan-benchmark',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.19848',
  feed: 'https://arxiv.org/html/2610.19848',
  terms: 'Table 3 from the OpenTWBench paper (arXiv:2610.19848, CC BY 4.0).',
  headline: 'Accuracy on the 22,021-row tw-exam-bench stratified sample of Traditional Chinese Taiwan national examinations.',
  stats: {
    boxedRate: { name: 'Boxed Format Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.19848');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /tw-exam-bench/i.test(t.caption));
    if (!tbl) throw new Error('OpenTWBench Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      if (/\(Instruct\s*\/\s*Reasoning\)/i.test(raw) && (r[1] ?? '').includes('/')) {
        const base = raw.replace(/\s*\(Instruct\s*\/\s*Reasoning\)\s*/i, '').trim();
        const accs = (r[1] ?? '').split('/').map((s) => firstNum(s));
        const boxs = (r[2] ?? '').split('/').map((s) => firstNum(s));
        const settings = ['Instruct', 'Reasoning'];
        for (let i = 0; i < 2; i++) {
          if (accs[i] === undefined) continue;
          rows.push({
            model: guardSnapshot(base),
            setting: settings[i],
            score: accs[i]!,
            ...(boxs[i] !== undefined ? { metrics: { boxedRate: boxs[i]! } } : {}),
          });
        }
        continue;
      }
      const name = raw.replace(/\s*\(anchor[^)]*\)\s*/i, '').trim();
      const acc = firstNum(r[1]);
      const boxed = firstNum(r[2]);
      if (acc === undefined) continue;
      rows.push({
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: acc,
        ...(boxed !== undefined ? { metrics: { boxedRate: boxed } } : {}),
      });
    }
    return rows;
  },
};

export default board;
