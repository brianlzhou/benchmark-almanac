import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-acl.1756.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2508.03963';

interface ModelSpec {
  model: string;
  ctxCol: number;
  cotCol: number;
}

const MODELS: ModelSpec[] = [
  { model: 'Qwen2.5-14B', ctxCol: 5, cotCol: 6 },
  { model: 'Llama3.2-3B', ctxCol: 7, cotCol: 8 },
  { model: 'Mathstral-7B', ctxCol: 9, cotCol: 10 },
  { model: 'GPT-4o-mini', ctxCol: 11, cotCol: 12 },
];

function normSetting(raw: string): string {
  const s = raw.trim().toLowerCase();
  if (s.startsWith('na')) return 'naive';
  if (s === 'base') return 'base';
  if (s.startsWith('con') || s === 'ctx') return 'context';
  if (s === 'cot') return 'cot';
  return s;
}

export default {
  benchmark: 'symbolbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from SymbolBench (ACL Anthology 2026.findings-acl.1756, Tables 9, 10, and 11), licensed under CC BY 4.0.',
  headline:
    'Composite mean score (0 to 100 scale, higher is better) under the canonical Context prompting setting across all three SymbolBench scientific discovery tasks for the four LLMs evaluated on every task: four-dimension average OOD SR2 on coupled differential equations (Table 9), OOD accuracy on Boolean network inference (Table 10), and F1 on causal discovery (Table 11), with the CoT composite score reported as a stat. Undated GPT-4o-mini is guarded.',
  parts: {
    cde_ood_sr2: { name: 'CDE OOD SR2 (4-Dim Avg)', unit: '%', better: 'higher' },
    cde_id_sr2: { name: 'CDE ID SR2 (4-Dim Avg)', unit: '%', better: 'higher' },
    bn_ood_acc: { name: 'Boolean Network OOD Acc', unit: '%', better: 'higher' },
    bn_id_acc: { name: 'Boolean Network ID Acc', unit: '%', better: 'higher' },
    scm_f1: { name: 'Causal Discovery F1', unit: '%', better: 'higher' },
  },
  stats: {
    cot_composite: {
      name: 'CoT Composite Score',
      unit: 'score',
      better: 'higher',
      note: 'Same three-task composite mean under CoT prompting (Tables 9, 10, and 11).',
    },
  },
  aliases: {
    'Qwen2.5-14B': 'qwen2-5-14b',
    'Llama3.2-3B': 'llama-3-2-3b',
    'Mathstral-7B': 'mathstral-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);

    // Table 9: 4 dimensions of CDEs, each has 8 rows of 17 numbers (row 2 = ID SR2, row 4 = OOD SR2)
    const sec9 = sliceBetween(
      text,
      /Table 9:\s*Symbolic regression results for CDEs/i,
      /that tree edit distance may not capture/i,
      12000,
    );
    const t9NumRows: number[][] = [];
    for (const line of sec9.split(/\r?\n/)) {
      const nums = line.match(/\b\d+(?:\.\d+)?\b/g);
      if (!nums || nums.length < 17) continue;
      const tail = nums.slice(-17).map(Number);
      if (tail.every(Number.isFinite)) t9NumRows.push(tail);
    }
    if (t9NumRows.length !== 32) {
      throw new Error(`symbolbench: expected 32 numeric rows in Table 9, got ${t9NumRows.length}`);
    }

    const avgDim = (rowOffset: number, col: number) => {
      let s = 0;
      for (let d = 0; d < 4; d++) s += t9NumRows[d * 8 + rowOffset][col];
      return round(s / 4, 2);
    };

    // Table 10: Boolean network inference (ID Acc = col 2, OOD Acc = col 9 of 16 numbers)
    const sec10 = sliceBetween(
      text,
      /Table 10:\s*Comparison of Boolean network inference/i,
      /Table 11:\s*Performance comparison/i,
      4000,
    );
    const bnMap = new Map<string, { idAcc: number; oodAcc: number }>();
    const bnOrder = [
      'Qwen2.5-14B',
      'Qwen2.5-14B',
      'Qwen2.5-14B',
      'Qwen2.5-14B',
      'Llama3.2-3B',
      'Llama3.2-3B',
      'Mathstral-7B',
      'Mathstral-7B',
      'GPT-4o-mini',
      'GPT-4o-mini',
    ];
    let bnIdx = 0;
    for (const line of sec10.split(/\r?\n/)) {
      const m = line.match(/\b(Naïve|Naive|Base|Context|CoT)\s+((?:\d+(?:\.\d+)?\s+){15}\d+(?:\.\d+)?)\s*$/);
      if (!m) continue;
      const setting = normSetting(m[1]);
      const nums = m[2].trim().split(/\s+/).map(Number);
      const model = bnOrder[bnIdx++];
      if (model && nums.length === 16) {
        bnMap.set(`${model}|${setting}`, { idAcc: nums[2], oodAcc: nums[9] });
      }
    }
    if (bnMap.size !== 10) {
      throw new Error(`symbolbench: expected 10 LLM rows in Table 10, got ${bnMap.size}`);
    }

    // Table 11: Causal discovery (F1 = col 0 of 9 numbers)
    const sec11 = sliceBetween(text, /Table 11:\s*Performance comparison of causal discovery/i, /\(e\)\s*x5/i, 4000);
    const scmMap = new Map<string, number>();
    const scmOrder = [...bnOrder, 'ChatTS-14B', 'ChatTS-14B'];
    let scmIdx = 0;
    for (const line of sec11.split(/\r?\n/)) {
      const m = line.match(/\b(Naïve|Naive|Base|Context|CoT)\s+((?:\d+(?:\.\d+)?\s+){8}\d+(?:\.\d+)?)\s*$/);
      if (!m) continue;
      const setting = normSetting(m[1]);
      const nums = m[2].trim().split(/\s+/).map(Number);
      const model = scmOrder[scmIdx++];
      if (model && nums.length === 9) {
        scmMap.set(`${model}|${setting}`, nums[0]);
      }
    }
    if (scmMap.size < 10) {
      throw new Error(`symbolbench: expected >=10 LLM rows in Table 11, got ${scmMap.size}`);
    }

    return MODELS.map((spec) => {
      const idSr2 = avgDim(2, spec.ctxCol);
      const oodSr2 = avgDim(4, spec.ctxCol);
      const cotOodSr2 = avgDim(4, spec.cotCol);
      const bnCtx = bnMap.get(`${spec.model}|context`);
      const bnCot = bnMap.get(`${spec.model}|cot`);
      const scmCtx = scmMap.get(`${spec.model}|context`);
      const scmCot = scmMap.get(`${spec.model}|cot`);
      if (!bnCtx || !bnCot || scmCtx === undefined || scmCot === undefined) {
        throw new Error(`symbolbench: missing metric for ${spec.model}`);
      }
      return {
        model: guardSnapshot(spec.model),
        score: round((oodSr2 + bnCtx.oodAcc + scmCtx) / 3, 2),
        metrics: {
          cde_ood_sr2: oodSr2,
          cde_id_sr2: idSr2,
          bn_ood_acc: bnCtx.oodAcc,
          bn_id_acc: bnCtx.idAcc,
          scm_f1: scmCtx,
          cot_composite: round((cotOodSr2 + bnCot.oodAcc + scmCot) / 3, 2),
        },
      };
    });
  },
} satisfies Leaderboard;
