import {
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.18944';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'DeepSeek-V3.1': 'deepseek-v3-1',
  'Qwen3-32B': 'qwen3-32b',
  'K2-think': 'k2-think',
};

export default {
  benchmark: 'ntp4vc',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms: 'Static paper results from NTP4VC (arXiv:2601.18944, Table 5), licensed under CC BY 4.0.',
  parts: {
    lean_p8: { name: 'Lean Pass@8', group: 'Pass@8', unit: '%', better: 'higher' },
    rocq_p8: { name: 'Rocq Pass@8', group: 'Pass@8', unit: '%', better: 'higher' },
    isabelle_p8: { name: 'Isabelle Pass@8', group: 'Pass@8', unit: '%', better: 'higher' },
    lean_p4: { name: 'Lean Pass@4', group: 'Pass@4', unit: '%', better: 'higher' },
    rocq_p4: { name: 'Rocq Pass@4', group: 'Pass@4', unit: '%', better: 'higher' },
    isabelle_p4: { name: 'Isabelle Pass@4', group: 'Pass@4', unit: '%', better: 'higher' },
    lean_p1: { name: 'Lean Pass@1', group: 'Pass@1', unit: '%', better: 'higher' },
    rocq_p1: { name: 'Rocq Pass@1', group: 'Pass@1', unit: '%', better: 'higher' },
    isabelle_p1: { name: 'Isabelle Pass@1', group: 'Pass@1', unit: '%', better: 'higher' },
  },
  headline:
    'Plain mean Pass@8 (%) across all three interactive theorem provers (Lean, Rocq, and Isabelle) on the 600 verification conditions of NTP4VC from Table 5 of arXiv:2601.18944. Higher is better. Single-attempt GPT-o4-mini-high, single-prover specialized models (Goedel-Prover-V2-32B, DeepSeek-Prover-V2-671B, Minilang), and classical hammers are excluded to keep all rows comparable across the full 3-prover Pass@8 suite. Variant-unspecified Qwen3-235B-A22B remains unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 5:\s*Pass rates \(Pass@1, Pass@4, Pass@8\)/i.test(t.caption) &&
        t.rows.some((r) => /DeepSeek-V3\.1/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('ntp4vc: Table 5 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^(Model|CoqHammer)/i.test(raw)) continue;
      // Columns: Model | Lean P@1, P@4, P@8 | Rocq P@1, P@4, P@8 | Isabelle P@1, P@4, P@8
      const leanP1 = firstNum(r[1]);
      const leanP4 = firstNum(r[2]);
      const leanP8 = firstNum(r[3]);
      const rocqP1 = firstNum(r[4]);
      const rocqP4 = firstNum(r[5]);
      const rocqP8 = firstNum(r[6]);
      const isaP1 = firstNum(r[7]);
      const isaP4 = firstNum(r[8]);
      const isaP8 = firstNum(r[9]);
      // Only include models evaluated across all 3 provers under the full n=8 Pass@8 budget
      if (
        leanP1 === undefined ||
        leanP4 === undefined ||
        leanP8 === undefined ||
        rocqP1 === undefined ||
        rocqP4 === undefined ||
        rocqP8 === undefined ||
        isaP1 === undefined ||
        isaP4 === undefined ||
        isaP8 === undefined
      ) {
        continue;
      }

      const model = /^Qwen3-235B-A22B$/i.test(raw)
        ? 'Qwen3-235B-A22B (variant unspecified)'
        : raw;

      rows.push({
        model,
        score: round((leanP8 + rocqP8 + isaP8) / 3, 2),
        metrics: {
          lean_p8: leanP8,
          rocq_p8: rocqP8,
          isabelle_p8: isaP8,
          lean_p4: leanP4,
          rocq_p4: rocqP4,
          isabelle_p4: isaP4,
          lean_p1: leanP1,
          rocq_p1: rocqP1,
          isabelle_p1: isaP1,
        },
      });
    }
    if (rows.length !== 4) {
      throw new Error(`ntp4vc: expected 4 full-suite Pass@8 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
