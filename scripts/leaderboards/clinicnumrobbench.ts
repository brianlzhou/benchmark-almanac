import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact checkpoints from Table 5 (Appendix A.2) plus size column to distinguish Gemma-3 4B vs 27B
function mapClinicModel(rawName: string, size: string): { model: string; setting?: string } {
  const s = cleanCell(rawName);
  if (s === 'medgemma-it') return { model: 'MedGemma-4B-IT' };
  if (s === 'gemma-3-it' && size === '4B') return { model: 'Gemma-3-4B-IT' };
  if (s === 'gemma-3-it' && size === '27B') return { model: 'Gemma-3-27B-IT' };
  if (s === 'MediPhi') return { model: 'MediPhi-Instruct' };
  if (s === 'Phi-3.5-mini-reasoning') return { model: 'Phi-3.5-mini', setting: 'reasoning' };
  if (s === 'Meditron3-Qwen2.5') return { model: 'Meditron3-Qwen2.5-7B' };
  if (s === 'Meditron3-Llama') return { model: 'Meditron3-8B' };
  if (s === 'UltraMedical') return { model: 'Llama-3.1-8B-UltraMedical' };
  if (s === 'Huatuo-o1') return { model: 'HuatuoGPT-o1-8B' };
  if (s === 'Qwen-2.5') return { model: 'Qwen2.5-7B-Instruct' };
  if (s === 'llama-3.1') return { model: 'Llama-3.1-8B-Instruct' };
  if (s === 'DeepSeek-R1-Distill') return { model: 'DeepSeek-R1-Distill-Llama-8B' };
  if (s === 'Qwen3') return { model: 'Qwen3-8B', setting: 'non-thinking' };
  if (s === 'Qwen3-reasoning') return { model: 'Qwen3-8B', setting: 'reasoning' };
  if (s === 'llama-3.3') return { model: 'Llama-3.3-70B-Instruct' };
  return { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'clinicnumrobbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.901/',
  feed: 'https://aclanthology.org/2026.findings-acl.901.pdf',
  terms: 'Tables 3 and 5 from the ClinicNumRobBench paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Unweighted mean exact accuracy (%) across all four clinical numeracy tasks (Retrieval, Arithmetic, Comparison, Aggregation) and all three context formats (Structured, Fixed, Variant) from Table 3.',
  parts: {
    retrieval: { name: 'Value Retrieval', group: 'Task' },
    arithmetic: { name: 'Arithmetic', group: 'Task' },
    comparison: { name: 'Relational Comparison', group: 'Task' },
    aggregation: { name: 'Aggregation', group: 'Task' },
    structured: { name: 'Structured Context', group: 'Context Format' },
    fixed: { name: 'Fixed Template', group: 'Context Format' },
    variant: { name: 'Variant Template', group: 'Context Format' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Retrieval\s+Arithmetic\s+Comparison\s+Aggregation/, /Table\s+3:\s*Accuracy \(%\) of LLMs/, 7000);
    const out: LeaderboardRow[] = [];
    // Each data row has: Name  Size  (Struct Fixed delta Variant delta) x 4 = 20 numbers
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.-]+)\s+(4B|7B|8B|27B|70B|N\/A)\s+((?:[+-]?\d+(?:\.\d+)?\s+){19}[+-]?\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const spec = mapClinicModel(m[1], m[2]);
      const n = m[3].trim().split(/\s+/).map(Number);
      // Indices for each task: [Struct, Fixed, (delta), Variant, (delta)] => 0,1,3; 5,6,8; 10,11,13; 15,16,18
      const ret = [n[0], n[1], n[3]];
      const ari = [n[5], n[6], n[8]];
      const cmp = [n[10], n[11], n[13]];
      const agg = [n[15], n[16], n[18]];
      const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
      const retrieval = round(mean(ret), 2);
      const arithmetic = round(mean(ari), 2);
      const comparison = round(mean(cmp), 2);
      const aggregation = round(mean(agg), 2);
      const structured = round(mean([ret[0], ari[0], cmp[0], agg[0]]), 2);
      const fixed = round(mean([ret[1], ari[1], cmp[1], agg[1]]), 2);
      const variant = round(mean([ret[2], ari[2], cmp[2], agg[2]]), 2);
      out.push({
        model: spec.model,
        ...(spec.setting ? { setting: spec.setting } : {}),
        score: round((retrieval + arithmetic + comparison + aggregation) / 4, 2),
        metrics: {
          retrieval,
          arithmetic,
          comparison,
          aggregation,
          structured,
          fixed,
          variant,
        },
      });
    }
    if (out.length !== 17) throw new Error(`clinicnumrobbench: expected 17 rows, got ${out.length}`);
    return out;
  },
};

export default board;
