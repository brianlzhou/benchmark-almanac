import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/pb2-grad-ax-tables.ts';

const ARXIV = '2306.14565';

// Table 12 caption: "Ours means Finetuned mPLUG-Owl-7B. All the LMMs are 7B versions
// to make a fair comparison." Never credit fine-tuned Ours to base mplug-owl.
const MODEL_MAP: Record<string, string> = {
  Ours: 'LRV-Instruction mPLUG-Owl-7B',
  LLaVA1_5: 'llava-v1.5-7b',
  'LLaVA1.5': 'llava-v1.5-7b',
  MiniGPTv2: 'MiniGPT-v2',
  MiniGPT4: 'MiniGPT-4',
  LLaVA: 'LLaVA-7B',
  InstructBLIP: 'InstructBLIP-7B',
  MMGPT: 'Multimodal-GPT-7B',
  'mPLUG-Owl': 'mPLUG-Owl',
};

export default {
  benchmark: 'gavie',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from GAVIE (arXiv:${ARXIV}, Tables 6 and 12).`,
  headline: 'Unweighted mean of GAVIE Accuracy and Relevancy scores (0 to 10 scale) across 7B vision-language models from Table 12, with Accuracy, Relevancy, and negative-instruction category scores from Table 6 in parts.',
  parts: {
    accuracy: { name: 'Accuracy', group: 'Overall' },
    relevancy: { name: 'Relevancy', group: 'Overall' },
    neg1Acc: { name: 'Neg1 Nonexistent Object Accuracy', group: 'Negative Instructions' },
    neg2Acc: { name: 'Neg2 Existent Object Accuracy', group: 'Negative Instructions' },
    neg3Acc: { name: 'Neg3 Knowledge Manipulation Accuracy', group: 'Negative Instructions' },
    neg1Rele: { name: 'Neg1 Nonexistent Object Relevancy', group: 'Negative Instructions' },
    neg2Rele: { name: 'Neg2 Existent Object Relevancy', group: 'Negative Instructions' },
    neg3Rele: { name: 'Neg3 Knowledge Manipulation Relevancy', group: 'Negative Instructions' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t12 = tables.find(
      (t) => /Table 12:/i.test(t.caption) && /More comparison results/i.test(t.caption) && /GAVIE/i.test(t.caption),
    );
    const t6 = tables.find(
      (t) => /Table 6:/i.test(t.caption) && /Nonexistent Object Manipulation/i.test(t.caption),
    );
    if (!t12) throw new Error('gavie: Table 12 not found');

    const hdr12 = t12.rows[0] ?? [];
    const accRow = t12.rows.find((r) => /^Acc\b/i.test((r[0] ?? '').trim()));
    const relRow = t12.rows.find((r) => /^Rele\b/i.test((r[0] ?? '').trim()));
    if (!accRow || !relRow) throw new Error('gavie: missing Acc/Rele rows in Table 12');

    const negByModel = new Map<string, Record<string, number>>();
    if (t6 && t6.rows.length > 1) {
      const hdr6 = t6.rows[0] ?? [];
      for (const r of t6.rows.slice(1)) {
        const cat = (r[0] ?? '').trim();
        const met = (r[1] ?? '').trim();
        const isAcc = /^Accuracy/i.test(met);
        const isRel = /^Relevancy/i.test(met);
        if (!isAcc && !isRel) continue;
        const prefix = cat === 'Neg1' ? 'neg1' : cat === 'Neg2' ? 'neg2' : cat === 'Neg3' ? 'neg3' : '';
        if (!prefix) continue;
        const key = `${prefix}${isAcc ? 'Acc' : 'Rele'}`;
        for (let ci = 2; ci < hdr6.length; ci++) {
          const m = (hdr6[ci] ?? '').trim();
          const v = firstNum(r[ci]);
          if (!m || v === undefined) continue;
          const rec = negByModel.get(m) ?? {};
          rec[key] = round(v, 2);
          negByModel.set(m, rec);
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (let ci = 1; ci < hdr12.length; ci++) {
      const raw = (hdr12[ci] ?? '').trim();
      if (!raw) continue;
      const acc = firstNum(accRow[ci]);
      const rel = firstNum(relRow[ci]);
      if (acc === undefined || rel === undefined) continue;

      const metrics: Record<string, number> = {
        accuracy: round(acc, 2),
        relevancy: round(rel, 2),
      };
      const neg = negByModel.get(raw);
      if (neg) Object.assign(metrics, neg);

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round((acc + rel) / 2, 2),
        metrics,
      });
    }

    if (rows.length !== 8) throw new Error(`gavie: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
