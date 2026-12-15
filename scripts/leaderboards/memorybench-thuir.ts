import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';

const ARXIV = '2510.17281';

const HARNESS_MAP: Record<string, string | undefined> = {
  Vanilla: undefined,
  'BM25-M': 'BM25-M',
  'BM25-S': 'BM25-S',
  'Embed-M': 'Embed-M',
  'Embed-S': 'Embed-S',
  'A-Mem': 'A-Mem',
  MemoryOS: 'MemoryOS',
};

export default {
  benchmark: 'memorybench-thuir',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MemoryBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 10, 11, and 15.`,
  headline:
    'Unweighted mean off-policy min-max normalized score (%, scaled from 0 to 1, aligned to the Qwen3-8B dataset normalization scale) across the Open, Academic, and Legal domains in Tables 10 and 15 (excluding Mem0 which did not finish the Open domain), with per-domain scores in parts and mean Z-score in stats.',
  harnesses: 'system',
  parts: {
    openDomain: { name: 'Open Domain', group: 'Domain' },
    academicDomain: { name: 'Academic Domain', group: 'Domain' },
    legalDomain: { name: 'Legal Domain', group: 'Domain' },
  },
  stats: {
    meanZScore: { name: 'Mean Domain Z-Score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t10 = tables.find(
      (x) => /Table\s*10\b/i.test(x.caption) && /Qwen3-8B/i.test(x.caption) && /min-max/i.test(x.caption),
    );
    const t11 = tables.find(
      (x) => /Table\s*11\b/i.test(x.caption) && /Qwen3-8B/i.test(x.caption) && /Z-score/i.test(x.caption),
    );
    const t15 = tables.find(
      (x) => /Table\s*15\b/i.test(x.caption) && /Qwen3-32B/i.test(x.caption),
    );
    if (!t10 || !t11 || !t15) throw new Error('memorybench-thuir: Tables 10, 11, and 15 not found');

    const z8b = new Map<string, number>();
    for (const r of t11.rows.slice(2)) {
      const sys = (r[0] ?? '').trim();
      const o = firstNum(r[1]);
      const a = firstNum(r[2]);
      const l = firstNum(r[3]);
      if (sys && o !== undefined && a !== undefined && l !== undefined) {
        z8b.set(sys, round((o + a + l) / 3, 4));
      }
    }

    const rows: LeaderboardRow[] = [];

    for (const r of t10.rows.slice(2)) {
      const sys = (r[0] ?? '').trim();
      if (!(sys in HARNESS_MAP)) continue;
      const o = firstNum(r[1]);
      const a = firstNum(r[2]);
      const l = firstNum(r[3]);
      if (o === undefined || a === undefined || l === undefined) continue;

      const metrics: Record<string, number> = {
        openDomain: round(o * 100, 2),
        academicDomain: round(a * 100, 2),
        legalDomain: round(l * 100, 2),
      };
      const z = z8b.get(sys);
      if (z !== undefined) metrics.meanZScore = z;

      const row: LeaderboardRow = {
        model: 'Qwen3-8B',
        score: round(((o + a + l) / 3) * 100, 2),
        metrics,
      };
      const harness = HARNESS_MAP[sys];
      if (harness) row.harness = harness;
      else row.setting = 'Off-policy vanilla';
      rows.push(row);
    }

    for (const r of t15.rows.slice(2)) {
      const sys = (r[0] ?? '').trim();
      if (!(sys in HARNESS_MAP)) continue;
      const o = firstNum(r[1]);
      const zo = firstNum(r[2]);
      const a = firstNum(r[3]);
      const za = firstNum(r[4]);
      const l = firstNum(r[5]);
      const zl = firstNum(r[6]);
      if (o === undefined || a === undefined || l === undefined) continue;

      const metrics: Record<string, number> = {
        openDomain: round(o * 100, 2),
        academicDomain: round(a * 100, 2),
        legalDomain: round(l * 100, 2),
      };
      if (zo !== undefined && za !== undefined && zl !== undefined) {
        metrics.meanZScore = round((zo + za + zl) / 3, 4);
      }

      const row: LeaderboardRow = {
        model: 'Qwen3-32B',
        score: round(((o + a + l) / 3) * 100, 2),
        metrics,
      };
      const harness = HARNESS_MAP[sys];
      if (harness) row.harness = harness;
      else row.setting = 'Off-policy vanilla';
      rows.push(row);
    }

    if (rows.length < 14) throw new Error(`memorybench-thuir: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
