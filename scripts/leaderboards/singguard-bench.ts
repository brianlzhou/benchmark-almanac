import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2606.22873';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'singguard-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from SingGuard-Bench (arXiv:2606.22873, Table 10), licensed under CC BY 4.0.',
  parts: {
    image_f1: { name: 'Image Split F1', group: 'F1', unit: '%', better: 'higher' },
    multimodal_f1: { name: 'Multimodal Split F1', group: 'F1', unit: '%', better: 'higher' },
    attack_f1: { name: 'Cross-Modal Attack Split F1', group: 'F1', unit: '%', better: 'higher' },
  },
  stats: {
    image_acc: { name: 'Image Split Accuracy', unit: '%', better: 'higher' },
    multimodal_acc: { name: 'Multimodal Split Accuracy', unit: '%', better: 'higher' },
    attack_acc: { name: 'Cross-Modal Attack Accuracy', unit: '%', better: 'higher' },
  },
  headline:
    'Mean unsafe-class F1 (%) averaged across Image, Multimodal, and Cross-Modal Attack splits on SingGuard-Bench from Table 10 of arXiv:2606.22873, scaled from 0 to 1 proportions to percentages. Higher is better. Bare Qwen3-VL-8B and Qwen3-VL-4B rows lack Instruct/Thinking tags and remain unlinked.',
  aliases: {
    'Llama-Guard-4-12B': 'llama-guard-4-12b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 10:\s*SingGuard-Bench results/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'Llama-Guard-4-12B'),
    );
    if (!tbl) throw new Error('singguard-bench: Table 10 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^(Model|Acc)$/i.test(raw) || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 12) continue;
      const [imgAcc, , , imgF1, mmAcc, , , mmF1, atkAcc, , , atkF1] = nums;
      const model = raw === 'Llama-Guard-4-12B' ? raw : guardSnapshot(raw);
      rows.push({
        model,
        score: round(((imgF1 + mmF1 + atkF1) / 3) * 100, 2),
        metrics: {
          image_f1: round(imgF1 * 100, 2),
          multimodal_f1: round(mmF1 * 100, 2),
          attack_f1: round(atkF1 * 100, 2),
          image_acc: round(imgAcc * 100, 2),
          multimodal_acc: round(mmAcc * 100, 2),
          attack_acc: round(atkAcc * 100, 2),
        },
      });
    }
    if (rows.length !== 9) throw new Error(`singguard-bench: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
