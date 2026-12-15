import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2607.01813';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

function parsePctCell(s: string | undefined): number | undefined {
  if (!s) return undefined;
  return firstNum(s.replace(/(\d)\s+(\d)/g, '$1$2'));
}

export default {
  benchmark: 'mmbench-live',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from MMBench-Live (arXiv:2607.01813, Table 1), licensed under CC BY 4.0.',
  parts: {
    cp: { name: 'Coarse Perception (CP)', group: 'L-2 Abilities', unit: '%', better: 'higher' },
    fp_s: { name: 'Fine-Grained Perception Single-Instance (FP-S)', group: 'L-2 Abilities', unit: '%', better: 'higher' },
    fp_c: { name: 'Fine-Grained Perception Cross-Instance (FP-C)', group: 'L-2 Abilities', unit: '%', better: 'higher' },
    ar: { name: 'Attribute Reasoning (AR)', group: 'L-2 Abilities', unit: '%', better: 'higher' },
    lr: { name: 'Logical Reasoning (LR)', group: 'L-2 Abilities', unit: '%', better: 'higher' },
    rr: { name: 'Relation Reasoning (RR)', group: 'L-2 Abilities', unit: '%', better: 'higher' },
  },
  headline:
    'Overall accuracy (%) on MMBench-Live across six L-2 multimodal abilities (CP, FP-S, FP-C, AR, LR, RR) from Table 1 of arXiv:2607.01813. Higher is better.',
  aliases: {
    'DeepSeek-VL-7B-Chat': 'deepseek-vl-7b-chat',
    'InstructBLIP-Vicuna-7B': 'instructblip-vicuna-7b',
    'LLaVA-v1.5-7B': 'llava-v1-5-7b',
    'mPLUG-Owl2-7B': 'mplug-owl2-llama2-7b',
    'Qwen3-VL-8B-Instruct': 'qwen3-vl-8b-instruct',
    'Qwen2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 1\s*:\s*Results on MMBench-Live/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'DeepSeek-VL-7B-Chat'),
    );
    if (!tbl) throw new Error('mmbench-live: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const model = (r[0] ?? '').trim();
      if (!model || model === 'Model' || isRefRow(model)) continue;
      const nums = r.slice(1).map(parsePctCell).filter((n): n is number => n !== undefined);
      if (nums.length < 7) continue;
      const [overall, cp, fpS, fpC, ar, lr, rr] = nums;
      rows.push({
        model,
        score: overall,
        metrics: { cp, fp_s: fpS, fp_c: fpC, ar, lr, rr },
      });
    }
    if (rows.length !== 6) throw new Error(`mmbench-live: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
