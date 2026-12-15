import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2610.17205';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'opendecisions',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from OpenDecisions / Jeff 1.1 (arXiv:2610.17205, Table 3), arXiv perpetual non-exclusive license.',
  parts: {
    intelligence: { name: 'Intelligence (I)', group: 'OpenDecisions', unit: 'score', better: 'higher' },
    calibration: { name: 'Calibration (C)', group: 'OpenDecisions', unit: 'score', better: 'higher' },
  },
  stats: {
    topTokenOutside: { name: 'Top token outside the options', unit: 'count', note: 'Table 22 counts OpenDecisions items for each zero-shot backbone.' },
    jev_cap: { name: 'JevBench-Open Capability', unit: 'score', better: 'higher' },
    jev_acc: { name: 'JevBench-Open Top-1 Accuracy', unit: '%', better: 'higher' },
  },
  headline:
    'OpenDecisions Capability score (mean of Intelligence and Calibration, 0 to 100 scale) from Table 3 of the Jeff 1.1 paper (arXiv:2610.17205). Higher is better. Unmodified zero-shot instruction-tuned backbones (Gemma 4 31B, Qwen3.6-27B, Gemma 4 12B, Qwen3.5-4B) map to catalog models, while task-trained decision systems remain unlinked.',
  aliases: {
    'Gemma 4 31B': 'gemma-4-31b-it',
    'Qwen3.6-27B': 'qwen3-6-27b',
    'Gemma 4 12B': 'gemma-4-12b-it',
    'Qwen3.5-4B': 'qwen3-5-4b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3\s*:\s*Main results/i.test(t.caption) &&
        t.rows.some((r) => r.some((c) => c === 'Jeff-1.1-Large')),
    );
    if (!tbl) throw new Error('opendecisions: Table 3 not found');

    const sizes = tables.find(t => /^Table 26\s*: Latency and Capability/.test(t.caption) && t.rows[0]?.[1] === 'Params');
    const options = tables.find(t => /^Table 22\s*: Next-token probability/.test(t.caption) && t.rows[1]?.[3] === 'Top token not an option');
    if (!sizes || !options) throw new Error('OpenDecisions size or option table missing');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const sys = (r[0] ?? '').trim();
      const backbone = (r[1] ?? '').trim();
      if (!sys || /^(System|Ours|Public systems)$/i.test(sys) || isRefRow(sys)) continue;
      const nums = r.slice(2).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 5) continue;
      const [intel, calib, cap, jevCap, jevAcc] = nums;
      const model = /^Zero-shot$/i.test(sys) ? backbone : sys;
      if (!model) continue;
      // Match Table 26 system labels literally. Neither +R variants nor AutoThink are interchangeable.
      const size = sizes.rows.find(row => row[0] === sys)?.[1]?.match(/^(\d+)B$/);
      const outside = sys === 'Zero-shot' ? options.rows.find(row => row[0] === backbone)?.[3] : undefined;
      if (sys === 'Zero-shot' && (!outside || !/^\d+$/.test(outside))) throw new Error('Missing zero-shot option count');
      rows.push({
        ...(size ? { params: Number(size[1]) } : {}),
        model,
        score: cap,
        metrics: {
          ...(outside !== undefined ? { topTokenOutside: Number(outside) } : {}),
          intelligence: intel,
          calibration: calib,
          jev_cap: jevCap,
          jev_acc: jevAcc,
        },
      });
    }
    if (rows.length < 14) throw new Error(`opendecisions: too few rows (${rows.length})`);
    return rows;
  },
} satisfies Leaderboard;
