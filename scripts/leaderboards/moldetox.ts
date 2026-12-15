import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.12181';

// Section 4.1 explicitly names Qwen3-4B-Instruct, Qwen3-VL-4B-Instruct, Qwen3-VL-8B-Instruct,
// Llama-3.1-8B-Instruct, and cites DeepSeek-R1 [48] for DeepSeek-Llama-70B (DeepSeek-R1-Distill-Llama-70B).
// GPT-4o has no snapshot suffix and stays guarded.
function parseModelVariant(raw: string): { model: string; setting?: string } {
  let s = raw.trim();
  let setting: string | undefined;

  if (/\bw\/\s*Color Image$/i.test(s)) {
    setting = 'With color image';
    s = s.replace(/\s*\bw\/\s*Color Image$/i, '').trim();
  } else if (/\bw\/\s*Image$/i.test(s)) {
    setting = 'With image';
    s = s.replace(/\s*\bw\/\s*Image$/i, '').trim();
  } else if (/\b4-Shot$/i.test(s)) {
    setting = '4-shot';
    s = s.replace(/\s*\b4-Shot$/i, '').trim();
  }

  s = s.replace(/\bInst\.$/i, 'Instruct');
  if (/^DeepSeek-Llama-70B$/i.test(s)) s = 'DeepSeek-R1-Distill-Llama-70B';
  return { model: guardSnapshot(s), setting };
}

export default {
  benchmark: 'moldetox',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MolDeTox (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 1 and 2.`,
  headline:
    'Unweighted mean exact-match accuracy (%) across Task 1 (single-step and multi-step toxic fragment identification) and Task 2 (single-step and multi-step non-toxic fragment generation) from Table 1, with Task 1, Task 2, and Task 3 SAFE generation accuracies from Table 2 in parts and F1, Levenshtein distance, validity, and property retention in stats.',
  parts: {
    t1SingleAcc: { name: 'Task 1 Single-Step Acc', group: 'Task 1' },
    t1MultiAcc: { name: 'Task 1 Multi-Step Acc', group: 'Task 1' },
    t2SingleAcc: { name: 'Task 2 Single-Step Acc', group: 'Task 2' },
    t2MultiAcc: { name: 'Task 2 Multi-Step Acc', group: 'Task 2' },
    t3SingleAcc: { name: 'Task 3 SAFE Single-Step Acc', group: 'Task 3' },
    t3MultiAcc: { name: 'Task 3 SAFE Multi-Step Acc', group: 'Task 3' },
  },
  stats: {
    t1MultiF1: { name: 'Task 1 Multi-Step F1', unit: '%', better: 'higher' },
    t2SingleLev: { name: 'Task 2 Single-Step Levenshtein', unit: 'score', better: 'lower' },
    t2MultiF1: { name: 'Task 2 Multi-Step F1', unit: '%', better: 'higher' },
    t2MultiLev: { name: 'Task 2 Multi-Step Levenshtein', unit: 'score', better: 'lower' },
    t3SingleValidity: { name: 'Task 3 SAFE Single-Step Validity', unit: '%', better: 'higher' },
    t3SinglePrs: { name: 'Task 3 SAFE Single-Step PRS', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t1 = tables.find(
      (x) => /Table 1\b/i.test(x.caption) && /Task 1 and Task 2 of MolDeTox/i.test(x.caption),
    );
    if (!t1) throw new Error('moldetox: Table 1 not found');
    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /Task 3 of MolDeTox/i.test(x.caption),
    );

    const t3Safe = new Map<
      string,
      { singleAcc?: number; multiAcc?: number; singleVal?: number; singlePrs?: number }
    >();
    if (t2) {
      let step: 'single' | 'multi' | null = null;
      let gen: 'smiles' | 'safe' | null = null;
      for (const r of t2.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (/^Single Step$/i.test(raw)) {
          step = 'single';
          continue;
        }
        if (/^Multi Step$/i.test(raw)) {
          step = 'multi';
          continue;
        }
        if (/^SMILES Generation$/i.test(raw)) {
          gen = 'smiles';
          continue;
        }
        if (/^SAFE Generation$/i.test(raw)) {
          gen = 'safe';
          continue;
        }
        if (gen !== 'safe' || !step || /^(?:LLMs|VLMs)$/i.test(raw)) continue;

        const acc = firstNum(r[1]);
        const val = firstNum(r[7]);
        const prs = firstNum(r[8]);
        if (acc === undefined) continue;
        const rec = t3Safe.get(raw) ?? {};
        if (step === 'single') {
          rec.singleAcc = acc;
          if (val !== undefined) rec.singleVal = val * 100;
          if (prs !== undefined) rec.singlePrs = prs * 100;
        } else {
          rec.multiAcc = acc;
        }
        t3Safe.set(raw, rec);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(3)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(?:LLMs|VLMs)$/i.test(raw)) continue;

      const t1s = firstNum(r[1]);
      const t1m = firstNum(r[2]);
      const t1f = firstNum(r[3]);
      const t2s = firstNum(r[4]);
      const t2sl = firstNum(r[5]);
      const t2m = firstNum(r[6]);
      const t2f = firstNum(r[7]);
      const t2ml = firstNum(r[8]);
      if (t1s === undefined || t1m === undefined || t2s === undefined || t2m === undefined) continue;

      const { model, setting } = parseModelVariant(raw);
      const score = round((t1s + t1m + t2s + t2m) / 4, 2);
      const metrics: Record<string, number> = {
        t1SingleAcc: round(t1s, 2),
        t1MultiAcc: round(t1m, 2),
        t2SingleAcc: round(t2s, 2),
        t2MultiAcc: round(t2m, 2),
      };
      if (t1f !== undefined) metrics.t1MultiF1 = round(t1f * 100, 2);
      if (t2sl !== undefined) metrics.t2SingleLev = round(t2sl, 2);
      if (t2f !== undefined) metrics.t2MultiF1 = round(t2f * 100, 2);
      if (t2ml !== undefined) metrics.t2MultiLev = round(t2ml, 2);

      const ex = t3Safe.get(raw);
      if (ex?.singleAcc !== undefined) metrics.t3SingleAcc = round(ex.singleAcc, 2);
      if (ex?.multiAcc !== undefined) metrics.t3MultiAcc = round(ex.multiAcc, 2);
      if (ex?.singleVal !== undefined) metrics.t3SingleValidity = round(ex.singleVal, 2);
      if (ex?.singlePrs !== undefined) metrics.t3SinglePrs = round(ex.singlePrs, 2);

      const row: LeaderboardRow = { model, score, metrics };
      if (setting) row.setting = setting;
      rows.push(row);
    }

    if (rows.length < 16) throw new Error(`moldetox: expected >=16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
