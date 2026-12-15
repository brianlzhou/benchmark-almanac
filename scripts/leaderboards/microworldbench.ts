import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2603.00585';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'microworldbench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from MicroWorldBench (arXiv:2603.00585, Table 1), arXiv perpetual non-exclusive license.',
  parts: {
    organ_level: { name: 'Organ-Level Score', group: 'Biological Scales', unit: 'score', better: 'higher' },
    cellular_level: { name: 'Cellular-Level Score', group: 'Biological Scales', unit: 'score', better: 'higher' },
    subcellular_level: { name: 'Subcellular-Level Score', group: 'Biological Scales', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall average MicroWorldBench video generation score (0 to 100 scale) across organ-level, cellular-level, and subcellular-level biological scales from Table 1 of arXiv:2603.00585. Higher is better.',
  aliases: {
    'CogVideoX-5B': 'cogvideox-5b',
    'Wan2.1-T2V-1.3B': 'wan2-1-t2v-1-3b',
    'Wan2.2-TI2V-5B': 'wan2-2-ti2v-5b',
    'Wan2.1-T2V-14B': 'wan2-1-t2v-14b',
    'Wan2.2-T2V-A14B': 'wan2-2-t2v-a14b',
    Sora: 'sora',
    Veo3: 'veo-3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 1:\s*Performance comparison of different video generation models on MicroWorldBench/i.test(
          t.caption,
        ) && t.rows.some((r) => r[0] === 'Veo3'),
    );
    if (!tbl) throw new Error('microworldbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').replace(/\s*\(Ours\)\s*$/i, '').trim();
      if (/^Open-Source Video Generation Models$/i.test(raw)) {
        open = true;
        continue;
      }
      if (/^Commercial Video Generation Models$/i.test(raw)) {
        open = undefined;
        continue;
      }
      if (
        !raw ||
        /^(Model|Open-Source Video|Commercial Video)/i.test(raw) ||
        isRefRow(raw)
      ) {
        continue;
      }
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 4) continue;
      const [avg, organ, cellular, subcellular] = nums;
      rows.push({
        model: raw, ...(open !== undefined ? { open } : {}),
        score: avg,
        metrics: {
          organ_level: organ,
          cellular_level: cellular,
          subcellular_level: subcellular,
        },
      });
    }
    if (rows.length !== 9) throw new Error(`microworldbench: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
