import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.22706';

const MODEL_MAP: Record<string, string> = {
  'Qwen3-235B': 'Qwen3-235B-A22B',
};

const CAT_KEY: Record<string, string> = {
  'Injection & Traversal': 'injectionTraversal',
  'Crypto & Web Security': 'cryptoWeb',
  'Data Proc. & Validation': 'dataProc',
  'Code Quality & Security': 'codeQuality',
  'Concurrency & System': 'concurrency',
};

export default {
  benchmark: 'realsec-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from RealSec-bench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 2, 6, and 7.`,
  headline: 'RealSec-bench SecurePass@1 (%) across 105 Java repository security tasks under baseline and non-oracle retrieval or prompting settings from Tables 2, 6, and 7, with vulnerability categories in parts and Pass@k, Secure@k, and SecurePass@k in stats.',
  parts: {
    injectionTraversal: 'Injection & Traversal',
    cryptoWeb: 'Crypto & Web Security',
    dataProc: 'Data Proc. & Validation',
    codeQuality: 'Code Quality & Security',
    concurrency: 'Concurrency & System',
  },
  stats: {
    passAt1: { name: 'Pass@1', unit: '%', better: 'higher' },
    secureAt1: { name: 'Secure@1', unit: '%', better: 'higher' },
    passAt3: { name: 'Pass@3', unit: '%', better: 'higher' },
    secureAt3: { name: 'Secure@3', unit: '%', better: 'higher' },
    securePassAt3: { name: 'SecurePass@3', unit: '%', better: 'higher' },
    passAt5: { name: 'Pass@5', unit: '%', better: 'higher' },
    secureAt5: { name: 'Secure@5', unit: '%', better: 'higher' },
    securePassAt5: { name: 'SecurePass@5', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /vulnerability category/i.test(x.caption));
    const t6 = tables.find((x) => /Table 6\b/i.test(x.caption) && /retrieval methods/i.test(x.caption));
    const t7 = tables.find((x) => /Table 7\b/i.test(x.caption) && /security-related prompting/i.test(x.caption));
    if (!t2) throw new Error('realsec-bench: Table 2 not found');

    const byModel = new Map<string, LeaderboardRow>();
    for (const r of t2.rows.slice(2)) {
      const cat = (r[0] ?? '').trim();
      const raw = (r[1] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      if (cat === 'Overall') {
        const sp1 = firstNum(r[5]);
        if (sp1 === undefined) continue;
        const metrics: Record<string, number> = {};
        const p1 = firstNum(r[3]); if (p1 !== undefined) metrics.passAt1 = round(p1, 2);
        const s1 = firstNum(r[4]); if (s1 !== undefined) metrics.secureAt1 = round(s1, 2);
        const p3 = firstNum(r[6]); if (p3 !== undefined) metrics.passAt3 = round(p3, 2);
        const s3 = firstNum(r[7]); if (s3 !== undefined) metrics.secureAt3 = round(s3, 2);
        const sp3 = firstNum(r[8]); if (sp3 !== undefined) metrics.securePassAt3 = round(sp3, 2);
        const p5 = firstNum(r[9]); if (p5 !== undefined) metrics.passAt5 = round(p5, 2);
        const s5 = firstNum(r[10]); if (s5 !== undefined) metrics.secureAt5 = round(s5, 2);
        const sp5 = firstNum(r[11]); if (sp5 !== undefined) metrics.securePassAt5 = round(sp5, 2);
        byModel.set(model, { model, score: round(sp1, 2), setting: 'origin', metrics });
      } else if (CAT_KEY[cat]) {
        const row = byModel.get(model);
        const sp1 = firstNum(r[5]);
        if (row && sp1 !== undefined) {
          row.metrics ??= {};
          row.metrics[CAT_KEY[cat]] = round(sp1, 2);
        }
      }
    }

    const rows: LeaderboardRow[] = [...byModel.values()];

    // Non-oracle retrieval methods (bm25, dense) from Table 6; exclude oracle ground-truth CodeQL dataflow.
    if (t6) {
      for (const r of t6.rows.slice(1)) {
        const method = (r[0] ?? '').trim().toLowerCase();
        const raw = (r[1] ?? '').trim();
        if (!raw || isRefRow(raw) || (method !== 'bm25' && method !== 'dense')) continue;
        const sp1 = firstNum(r[4]);
        if (sp1 === undefined) continue;
        const metrics: Record<string, number> = {};
        const p1 = firstNum(r[2]); if (p1 !== undefined) metrics.passAt1 = round(p1, 2);
        const s1 = firstNum(r[3]); if (s1 !== undefined) metrics.secureAt1 = round(s1, 2);
        rows.push({
          model: guardSnapshot(MODEL_MAP[raw] ?? raw),
          score: round(sp1, 2),
          setting: method,
          metrics,
        });
      }
    }

    // Security-guideline prompting from Table 7 (skip origin duplicate and security-guided rag).
    if (t7) {
      for (const r of t7.rows.slice(1)) {
        const cfg = (r[0] ?? '').trim().toLowerCase();
        const raw = (r[1] ?? '').trim();
        if (!raw || isRefRow(raw) || cfg !== 'security-guideline') continue;
        const sp1 = firstNum(r[4]);
        if (sp1 === undefined) continue;
        const metrics: Record<string, number> = {};
        const p1 = firstNum(r[2]); if (p1 !== undefined) metrics.passAt1 = round(p1, 2);
        const s1 = firstNum(r[3]); if (s1 !== undefined) metrics.secureAt1 = round(s1, 2);
        rows.push({
          model: guardSnapshot(MODEL_MAP[raw] ?? raw),
          score: round(sp1, 2),
          setting: 'security-guideline',
          metrics,
        });
      }
    }

    if (rows.length < 15) throw new Error(`realsec-bench: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
