import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.14063';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'Qwen-2.5-Max': 'qwen2-5-max',
  'Claude-3.7-Sonnet': 'claude-3-7-sonnet',
  'Llama-3.3': 'llama-3-3-70b-instruct',
  'OLMo-2-32B': 'olmo-2-32b-instruct',
  'DeepSeek-R1-Distill-Qwen-32B': 'deepseek-r1-distill-qwen-32b',
};

function normName(raw: string): string {
  const s = raw.trim();
  if (/^D-R1-D-Qwen-32B$/i.test(s)) return 'DeepSeek-R1-Distill-Qwen-32B';
  return s;
}

export default {
  benchmark: 'xcr-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from XCR-Bench (arXiv:2601.14063, Tables 3 and 4), licensed under CC BY-NC-ND 4.0.',
  headline:
    'Plain mean of the four CSI Identification and Prediction percentage metrics (HI-CSI, SI-CSI, HP-CSI, and SP-CSI) in Table 3, with CSI Adaptation averages from Table 4 in parts.',
  parts: {
    hard_id_csi: { name: 'Hard Identification (HI-CSI)', group: 'Identification' },
    soft_id_csi: { name: 'Soft Identification (SI-CSI)', group: 'Identification' },
    hard_pred_csi: { name: 'Hard Prediction (HP-CSI)', group: 'Prediction' },
    soft_pred_csi: { name: 'Soft Prediction (SP-CSI)', group: 'Prediction' },
    adapt_intra: { name: 'Adaptation Intra-Lingual (CSI-BERT)', group: 'Adaptation' },
    adapt_inter: { name: 'Adaptation Inter-Lingual (CSI-BERT)', group: 'Adaptation' },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl3 = tables.find(
      (t) =>
        /Table 3:/i.test(t.caption) &&
        t.rows.some((r) => /Qwen-2\.5-Max/i.test(r[0] ?? '')),
    );
    const tbl4 = tables.find(
      (t) =>
        /Table 4:/i.test(t.caption) &&
        t.rows.some((r) => /D-R1-D-Qwen-32B/i.test(r[0] ?? '')),
    );
    if (!tbl3) throw new Error('xcr-bench: Table 3 not found');

    const adapt = new Map<string, [number, number]>();
    if (tbl4) {
      for (const r of tbl4.rows) {
        const name = normName(r[0] ?? '');
        if (!name || isRefRow(name)) continue;
        const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
        if (nums.length >= 8) {
          const intra = round((nums[0] + nums[2] + nums[4] + nums[6]) / 4, 2);
          const inter = round((nums[1] + nums[3] + nums[5] + nums[7]) / 4, 2);
          adapt.set(name, [intra, inter]);
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tbl3.rows) {
      const raw = normName(r[0] ?? '');
      if (!raw || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 4) continue;
      const [hi, si, hp, sp] = nums;
      const metrics: Record<string, number> = {
        hard_id_csi: hi,
        soft_id_csi: si,
        hard_pred_csi: hp,
        soft_pred_csi: sp,
      };
      const ad = adapt.get(raw);
      if (ad) {
        metrics.adapt_intra = ad[0];
        metrics.adapt_inter = ad[1];
      }
      rows.push({
        model: KNOWN[raw] ? raw : guardSnapshot(raw),
        score: round((hi + si + hp + sp) / 4, 2),
        metrics,
      });
    }
    if (rows.length !== 8) throw new Error(`xcr-bench: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
