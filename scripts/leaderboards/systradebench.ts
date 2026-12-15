import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function mapSysTradeModel(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  if (/^Claude Sonnet$/i.test(s)) return { model: 'Claude Sonnet 4.5' };
  if (/^Claude Opus$/i.test(s)) return { model: 'Claude Opus 4.5' };
  if (/^Grok-4\.1 FR$/i.test(s)) return { model: 'Grok 4.1 Fast', setting: 'reasoning' };
  if (/^Grok-Code Fast$/i.test(s)) return { model: 'grok-code-fast-1' };
  return { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'systradebench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.04812',
  feed: 'https://arxiv.org/html/2604.04812',
  terms: 'Table 3 from the SysTradeBench paper (arXiv:2604.04812, CC BY 4.0).',
  headline: 'End-to-end Audit validity gate pass rate (%) across 12 quantitative trading strategy specifications.',
  parts: {
    parse: 'Parse Gate',
    schema: 'Schema Gate',
    exec: 'Execution Gate',
    determinism: 'Determinism Gate',
    antiLeak: 'Anti-Leakage Gate',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.04812');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+3\b/i.test(x.caption) && /Per-model validity gate pass rates/i.test(x.caption));
    if (!t) throw new Error('SysTradeBench Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const parse = firstNum(r[2]);
      const schema = firstNum(r[3]);
      const exec = firstNum(r[4]);
      const determinism = firstNum(r[5]);
      const antiLeak = firstNum(r[6]);
      const audit = firstNum(r[7]);
      if (audit === undefined) continue;
      const { model, setting } = mapSysTradeModel(name);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: audit,
        metrics: {
          ...(parse !== undefined ? { parse } : {}),
          ...(schema !== undefined ? { schema } : {}),
          ...(exec !== undefined ? { exec } : {}),
          ...(determinism !== undefined ? { determinism } : {}),
          ...(antiLeak !== undefined ? { antiLeak } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
