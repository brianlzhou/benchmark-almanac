import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact checkpoints from Tables 4 and 5 (Appendix B.1)
const MODEL_SPEC: Record<string, { model: string; extraSetting?: string }> = {
  'Gemini-3-Pro': { model: 'Gemini 3 Pro' },
  'ChatGPT-5.1': { model: 'GPT-5.1' },
  'Qwen3-VL-235B-A22B-Thinking': { model: 'Qwen3-VL-235B-A22B-Thinking' },
  'Qwen3-VL-32B-Thinking': { model: 'Qwen3-VL-32B-Thinking' },
  'Claude-Sonnet-4.5': { model: 'Claude Sonnet 4.5' },
  'InternVL3_5-241B-A28B': { model: 'InternVL3.5-241B-A28B' },
  'MiniCPM-V-4.5': { model: 'MiniCPM-V-4.5' },
  'InternVL3_5-30B-A3B': { model: 'InternVL3.5-30B-A3B' },
  'Grok-4-1-Fast-Reasoning': { model: 'Grok 4.1 Fast', extraSetting: 'reasoning' },
  'Llama-3.2-11B-Vision': { model: 'Llama-3.2-11B-Vision-Instruct' },
};

const board: Leaderboard = {
  benchmark: 'unifineval',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.2075/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.2075.pdf',
  terms: 'Tables 3, 4, 5, and 7 from the UniFinEval paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Overall average accuracy (%) across all six financial multimodal evaluation tasks under zero-shot and Chain-of-Thought settings from Tables 3 and 7.',
  parts: {
    evidenceLoc: { name: 'Financial Evidence Localization', group: 'Task' },
    crossModalCons: { name: 'Cross-Modal Consistency Verification', group: 'Task' },
    numericalDeriv: { name: 'Financial Numerical Derivation', group: 'Task' },
    macroTrend: { name: 'Macro-Industry Trend Reasoning', group: 'Task' },
    riskSignal: { name: 'Risk Signal Identification', group: 'Task' },
    investDecision: { name: 'Investment Decision Analysis', group: 'Task' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const t3 = sliceBetween(text, /Table\s+3:\s*Performance under zero-shot setting/, /models are provided in Appendix/, 5000);
    const t7 = sliceBetween(text, /Table\s+7:\s*Performance under CoT setting/, /Table\s+8:\s*Modality-necessity/, 5000);

    const parseTable = (sec: string, baseSetting: string): LeaderboardRow[] => {
      const rows = parsePdfRows(sec, { minNums: 7, maxNums: 7, skipRe: /^Financial Expert$/i });
      const res: LeaderboardRow[] = [];
      for (const r of rows) {
        const key = cleanCell(r.label);
        if (isRefRow(key)) continue;
        const spec = MODEL_SPEC[key];
        const model = spec ? spec.model : guardSnapshot(key);
        const setting = spec?.extraSetting ? `${baseSetting}, ${spec.extraSetting}` : baseSetting;
        const n = r.nums;
        res.push({
          model,
          setting,
          score: n[6],
          metrics: {
            evidenceLoc: n[0],
            crossModalCons: n[1],
            numericalDeriv: n[2],
            macroTrend: n[3],
            riskSignal: n[4],
            investDecision: n[5],
          },
        });
      }
      return res;
    };

    const zs = parseTable(t3, 'zero-shot');
    const cot = parseTable(t7, 'CoT');
    const out = [...zs, ...cot];
    if (out.length !== 20) throw new Error(`unifineval: expected 20 rows (10 models x 2 settings), got ${out.length}`);
    return out;
  },
};

export default board;
