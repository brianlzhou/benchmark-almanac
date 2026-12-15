import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact API model configurations from Table 10 (Appendix D)
const MODEL_SPEC: Record<string, { model: string; setting?: string }> = {
  'Claude-Sonnet-4.6': { model: 'Claude Sonnet 4.6' },
  'Qwen2.5-72B': { model: 'Qwen2.5-72B-Instruct' },
  'o4-mini': { model: 'o4-mini' },
  'GPT-4o': { model: 'GPT-4o (Nov 2024)' },
  'GPT-5.4': { model: 'GPT-5.4' },
  'Llama-3.3-70B': { model: 'Llama-3.3-70B-Instruct' },
  'o3-mini': { model: 'o3-mini' },
  'Gemini-2.5-Flash': { model: 'Gemini 2.5 Flash (snapshot unspecified)', setting: 'non-thinking' },
  'Grok-4.1-Fast': { model: 'Grok 4.1 Fast', setting: 'reasoning' },
  'Qwen-Max': { model: 'Qwen-Max' },
  'DeepSeek-V4-Flash': { model: 'DeepSeek-V4-Flash' },
  'Grok-4-Fast': { model: 'Grok 4 Fast', setting: 'non-reasoning' },
};

function stripRank(label: string): string {
  return cleanCell(label.replace(/^\d+\s+/, ''));
}

const board: Leaderboard = {
  benchmark: 'tide-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2454/',
  feed: 'https://aclanthology.org/2026.emnlp-main.2454.pdf',
  terms: 'Tables 3, 10, 13, and 14 from the TIDE-Bench paper at EMNLP 2026 (CC BY 4.0).',
  headline: 'Overall Dialogue Execution Accuracy (DEA, %) across all 1,542 samples, computed as the equal-weight mean of Chain-only, Drift-only All, and Joint All (514 samples each) from Table 3.',
  parts: {
    chainOnly: { name: 'Chain-only', group: 'Regime' },
    driftOnly: { name: 'Drift-only', group: 'Regime' },
    joint: { name: 'Joint', group: 'Regime' },
  },
  stats: {
    driftDra: { name: 'Drift-only DRA', unit: '%', better: 'higher', note: 'Drift Resolution Accuracy on Drift-only samples from Table 14.' },
    jointDra: { name: 'Joint DRA', unit: '%', better: 'higher', note: 'Drift Resolution Accuracy on Joint samples from Table 14.' },
    driftDrr: { name: 'Drift-only DRR', unit: '%', better: 'higher', note: 'Drift Recognition Rate on Drift-only samples from Table 14.' },
    jointDrr: { name: 'Joint DRR', unit: '%', better: 'higher', note: 'Drift Recognition Rate on Joint samples from Table 14.' },
    chainJir: { name: 'Chain-only JIR', unit: '%', better: 'higher', note: 'Joint L1 and L2 clarification identification rate on Chain-only samples from Table 13.' },
    jointJir: { name: 'Joint JIR', unit: '%', better: 'higher', note: 'Joint L1 and L2 clarification identification rate on Joint samples from Table 13.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const t3 = sliceBetween(text, /#\s+Model\s+Chain-only/, /Table\s+3:\s*DEA/, 8000);
    const t13 = sliceBetween(text, /Chain-only\s+Joint\s+Drift-only[\s\S]*?L1-IR/, /Table\s+13:\s*Chain-layer identification/, 8000);
    const t14 = sliceBetween(text, /Drift-only DRA\s+Joint DRA\s+DRR/, /Table\s+14:\s*Drift handling metrics/, 8000);

    const rows3 = parsePdfRows(t3, { minNums: 9, maxNums: 9 });
    const rows13 = parsePdfRows(t13, { minNums: 9, maxNums: 9 });
    const rows14 = parsePdfRows(t14, { minNums: 10, maxNums: 10 });

    const map13 = new Map(rows13.map((r) => [stripRank(r.label), r.nums]));
    const map14 = new Map(rows14.map((r) => [stripRank(r.label), r.nums]));

    const out: LeaderboardRow[] = [];
    for (const r of rows3) {
      const key = stripRank(r.label);
      const spec = MODEL_SPEC[key];
      const model = spec ? spec.model : guardSnapshot(key);
      const chainOnly = r.nums[0];
      const driftOnly = r.nums[4];
      const joint = r.nums[8];
      const metrics: Record<string, number> = {
        chainOnly,
        driftOnly,
        joint,
      };
      const r14 = map14.get(key);
      if (r14) {
        metrics.driftDra = r14[3];
        metrics.jointDra = r14[7];
        metrics.driftDrr = r14[8];
        metrics.jointDrr = r14[9];
      }
      const r13 = map13.get(key);
      if (r13) {
        metrics.chainJir = r13[2];
        metrics.jointJir = r13[6];
      }
      out.push({
        model,
        ...(spec?.setting ? { setting: spec.setting } : {}),
        score: round((chainOnly + driftOnly + joint) / 3, 2),
        metrics,
      });
    }
    if (out.length < 10) throw new Error(`tide-bench: expected 12 rows, got ${out.length}`);
    return out;
  },
};

export default board;
