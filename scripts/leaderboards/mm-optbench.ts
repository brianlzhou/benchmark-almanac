import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, isRefRow } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.12154';

function mapModel(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  const key = s.toLowerCase();
  if (key === 'gpt-5.4') return { model: 'gpt-5.4-2026-03-05', setting: 'high' };
  if (key === 'gemini 3.1 pro preview') return { model: 'Gemini 3.1 Pro', setting: 'high' };
  if (key === 'claude sonnet 4.6') return { model: 'Claude Sonnet 4.6', setting: 'high' };
  if (key === 'qwen-vl-max') return { model: 'Qwen-VL-Max (Aug 2025 snapshot)' };
  return { model: s };
}

const FAMILY_KEY: Record<string, string> = {
  'network optimization': 'network',
  'location / covering / assignment': 'location',
  'scheduling / sequencing': 'scheduling',
  'multi-period / system planning': 'multiPeriod',
  'routing / tour optimization': 'routing',
  'combinatorial / logical models': 'combinatorial',
};

const board: Leaderboard = {
  benchmark: 'mm-optbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 7 five-run mean solver-verified pass@1 (%) across all 780 multimodal mathematical optimization instances, paired with Valid Code Rate, pass@4, Table 8 optimization-family pass@1, and Table 9 difficulty pass@1.',
  parts: {
    network: { name: 'Network Optimization', group: 'Family', unit: '%', better: 'higher' },
    location: { name: 'Location / Covering / Assignment', group: 'Family', unit: '%', better: 'higher' },
    scheduling: { name: 'Scheduling / Sequencing', group: 'Family', unit: '%', better: 'higher' },
    multiPeriod: { name: 'Multi-Period / System Planning', group: 'Family', unit: '%', better: 'higher' },
    routing: { name: 'Routing / Tour Optimization', group: 'Family', unit: '%', better: 'higher' },
    combinatorial: { name: 'Combinatorial / Logical', group: 'Family', unit: '%', better: 'higher' },
    easy: { name: 'Easy', group: 'Difficulty', unit: '%', better: 'higher' },
    medium: { name: 'Medium', group: 'Difficulty', unit: '%', better: 'higher' },
    hard: { name: 'Hard', group: 'Difficulty', unit: '%', better: 'higher' },
  },
  stats: {
    validCodeRate: { name: 'Valid Code Rate', unit: '%', better: 'higher' },
    pass4: { name: 'Pass@4', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t7 = tables.find((t) => /^Table\s*7:/i.test(t.caption.trim()));
    if (!t7) throw new Error('mm-optbench: Table 7 not found');
    const t8 = tables.find((t) => /^Table\s*8:/i.test(t.caption.trim()));
    const t9 = tables.find((t) => /^Table\s*9:/i.test(t.caption.trim()));

    const partsByModel = new Map<string, Record<string, number>>();
    const collectMatrix = (tbl: typeof t8, rowKeyMap: Record<string, string>) => {
      if (!tbl || tbl.rows.length < 3) return;
      const hdr = tbl.rows[0] ?? [];
      const cols: { key: string; ci: number }[] = [];
      for (let ci = 1; ci < hdr.length; ci += 2) {
        const mn = (hdr[ci] ?? '').trim();
        if (mn && !/Avg/i.test(mn)) cols.push({ key: mn.toLowerCase(), ci });
      }
      for (const r of tbl.rows.slice(2)) {
        const rk = rowKeyMap[(r[0] ?? '').trim().toLowerCase()];
        if (!rk) continue;
        for (const { key, ci } of cols) {
          const v = firstNum(r[ci]);
          if (v === undefined) continue;
          let rec = partsByModel.get(key);
          if (!rec) { rec = {}; partsByModel.set(key, rec); }
          rec[rk] = v;
        }
      }
    };
    collectMatrix(t8, FAMILY_KEY);
    collectMatrix(t9, { easy: 'easy', medium: 'medium', hard: 'hard' });

    const out: LeaderboardRow[] = [];
    for (const r of t7.rows.slice(1)) {
      const raw = (r[1] ?? '').trim();
      if (!raw || isRefRow(raw) || /Avg\.?$/i.test(raw)) continue;
      const score = firstNum(r[3]);
      if (score === undefined) continue;

      const { model, setting } = mapModel(raw);
      const metrics: Record<string, number> = { ...(partsByModel.get(raw.toLowerCase()) ?? {}) };
      const vcr = firstNum(r[2]);
      const p4 = firstNum(r[4]);
      if (vcr !== undefined) metrics.validCodeRate = vcr;
      if (p4 !== undefined) metrics.pass4 = p4;

      out.push({
        model,
        ...(setting ? { setting } : {}),
        score,
        trials: 5,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
