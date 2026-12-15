import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

// Full model names verified from Introduction and Section 3 of arXiv:2605.07161.
const MODEL_MAP: Record<string, string> = {
  'Sonnet-4.6': 'Claude Sonnet 4.6',
  'K2.5': 'Kimi K2.5',
  'GPT-5.4': 'GPT-5.4',
};

function parseTokens(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const m = raw.trim().match(/^(\d+(?:\.\d+)?)\s*([KM])?$/i);
  if (!m) return firstNum(raw);
  const v = Number(m[1]);
  const unit = (m[2] ?? '').toUpperCase();
  if (unit === 'M') return Math.round(v * 1_000_000);
  if (unit === 'K') return Math.round(v * 1_000);
  return Math.round(v);
}

const board: Leaderboard = {
  benchmark: 'sregym',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.07161',
  feed: 'https://arxiv.org/html/2605.07161',
  terms: 'Table 3 from the SREGym paper (arXiv:2605.07161, CC BY 4.0).',
  headline: 'End-to-end incident resolution rate (E2E %) across all 90 SREGym scenarios with ambient noise enabled.',
  harnesses: 'system',
  stats: {
    diagnosis: { name: 'Diagnosis Rate (With Noise)', unit: '%', better: 'higher' },
    mitigation: { name: 'Mitigation Rate (With Noise)', unit: '%', better: 'higher' },
    cleanE2e: { name: 'End-to-End Rate (No Noise)', unit: '%', better: 'higher' },
    cleanDiagnosis: { name: 'Diagnosis Rate (No Noise)', unit: '%', better: 'higher' },
    cleanMitigation: { name: 'Mitigation Rate (No Noise)', unit: '%', better: 'higher' },
    ttd: { name: 'Time to Diagnose', unit: 'seconds', better: 'lower' },
    ttm: { name: 'Time to Mitigate', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.07161');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Overall benchmark results on SREGym/i.test(t.caption));
    if (!tbl) throw new Error('SREGym Table 3 not found');

    type Entry = {
      agent: string;
      model: string;
      noisy?: { diag?: number; mitig?: number; e2e: number; ttd?: number; ttm?: number; tokens?: number };
      clean?: { diag?: number; mitig?: number; e2e?: number };
    };
    const grouped = new Map<string, Entry>();
    for (const r of tbl.rows.slice(1)) {
      const agent = r[0]?.trim() ?? '';
      const rawModel = r[1]?.trim() ?? '';
      const noiseFlag = r[2]?.trim() ?? '';
      if (!agent || !rawModel || isRefRow(agent)) continue;
      const diag = firstNum(r[3]);
      const mitig = firstNum(r[4]);
      const e2e = firstNum(r[5]);
      const ttd = firstNum(r[6]);
      const ttm = firstNum(r[7]);
      const tokens = parseTokens(r[8]);
      if (e2e === undefined) continue;
      const key = `${agent}|${rawModel}`;
      const cur = grouped.get(key) ?? { agent, model: MODEL_MAP[rawModel] ?? rawModel };
      if (/■/.test(noiseFlag)) {
        cur.noisy = { diag, mitig, e2e, ttd, ttm, tokens };
      } else {
        cur.clean = { diag, mitig, e2e };
      }
      grouped.set(key, cur);
    }

    const rows: LeaderboardRow[] = [];
    for (const e of grouped.values()) {
      if (!e.noisy) continue;
      rows.push({
        model: guardSnapshot(e.model),
        harness: e.agent,
        score: e.noisy.e2e,
        ...(e.noisy.tokens !== undefined ? { tokens: e.noisy.tokens } : {}),
        metrics: {
          ...(e.noisy.diag !== undefined ? { diagnosis: e.noisy.diag } : {}),
          ...(e.noisy.mitig !== undefined ? { mitigation: e.noisy.mitig } : {}),
          ...(e.clean?.e2e !== undefined ? { cleanE2e: e.clean.e2e } : {}),
          ...(e.clean?.diag !== undefined ? { cleanDiagnosis: e.clean.diag } : {}),
          ...(e.clean?.mitig !== undefined ? { cleanMitigation: e.clean.mitig } : {}),
          ...(e.noisy.ttd !== undefined ? { ttd: e.noisy.ttd } : {}),
          ...(e.noisy.ttm !== undefined ? { ttm: e.noisy.ttm } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
