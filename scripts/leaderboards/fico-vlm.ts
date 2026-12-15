import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Section 4.1: instruct variants or thinking disabled via prompt for Table 3 main results
const MODEL_SPEC: Record<string, { model: string; setting?: string }> = {
  'GPT-5.2': { model: 'GPT-5.2' },
  'Gemini-3-Flash': { model: 'Gemini 3 Flash', setting: 'non-thinking' },
  'Qwen3-VL-8B': { model: 'Qwen3-VL-8B-Instruct' },
  'Qwen3-VL-2B': { model: 'Qwen3-VL-2B-Instruct' },
  'Qwen2.5-VL-7B': { model: 'Qwen2.5-VL-7B' },
  'InternVL3.5-8B': { model: 'InternVL3.5-8B' },
  'Kimi-VL-A3B': { model: 'Kimi-VL-A3B-Instruct' },
  Glyph: { model: 'Glyph' },
  'Gemma3-27B': { model: 'Gemma 3 27B' },
  'Gemma3-12B': { model: 'Gemma 3 12B' },
  'Qianfan-VL-8B': { model: 'Qianfan-VL-8B' },
  'GLM-4.6V': { model: 'GLM-4.6V', setting: 'non-thinking' },
  'GLM-4.1V-9B': { model: 'GLM-4.1V-9B-Thinking', setting: 'non-thinking' },
};

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

const board: Leaderboard = {
  benchmark: 'fico-vlm',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1758/',
  feed: 'https://aclanthology.org/2026.findings-acl.1758.pdf',
  terms: 'Tables 3 and 5 from the Fico paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Unweighted mean across OCR character accuracy (100 minus CER), NIAH retrieval accuracy, and VQA accuracy (%), each averaged across all seven image rendering variants from Tables 3 and 5.',
  parts: {
    ocr: { name: 'OCR Character Accuracy (100 minus CER)', group: 'Task' },
    niah: { name: 'NIAH Retrieval Accuracy', group: 'Task' },
    vqa: { name: 'VQA Accuracy', group: 'Task' },
  },
  stats: {
    ocrErr: { name: 'OCR Character Error Rate', unit: '%', better: 'lower', note: 'Mean OCR character error rate across all seven rendering variants.' },
    origNiah: { name: 'Original Rendering NIAH', unit: '%', better: 'higher', note: 'NIAH retrieval accuracy under default Original rendering from Table 3.' },
    origVqa: { name: 'Original Rendering VQA', unit: '%', better: 'higher', note: 'VQA accuracy under default Original rendering from Table 3.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const t3 = sliceBetween(text, /Task\s+Model\s+Orig\.\s+LowDPI\s+HighDPI/, /Table\s+3:\s*Main results for OCR/, 8000);
    const allRows = parsePdfRows(t3, { minNums: 7, maxNums: 7 });
    // Table 3 has 16 OCR rows (13 VLMs + 3 OCR-only), 13 NIAH rows, 13 VQA rows in order
    const ocrRows = allRows.slice(0, 16);
    const niahRows = allRows.slice(16, 29);
    const vqaRows = allRows.slice(29, 42);
    if (niahRows.length !== 13 || vqaRows.length !== 13) {
      throw new Error(`fico-vlm: unexpected Table 3 row counts (${ocrRows.length}, ${niahRows.length}, ${vqaRows.length})`);
    }

    const ocrMap = new Map(ocrRows.map((r) => [r.label, r.nums]));
    const vqaMap = new Map(vqaRows.map((r) => [r.label, r.nums]));
    const out: LeaderboardRow[] = [];

    for (const r of niahRows) {
      const ocrNums = ocrMap.get(r.label);
      const vqaNums = vqaMap.get(r.label);
      if (!ocrNums || !vqaNums) continue;
      const spec = MODEL_SPEC[r.label];
      const model = spec ? spec.model : guardSnapshot(r.label);
      const ocrErr = round(mean(ocrNums), 2);
      const ocr = round(100 - ocrErr, 2);
      const niah = round(mean(r.nums), 2);
      const vqa = round(mean(vqaNums), 2);
      out.push({
        model,
        ...(spec?.setting ? { setting: spec.setting } : {}),
        score: round((ocr + niah + vqa) / 3, 2),
        metrics: {
          ocr,
          niah,
          vqa,
          ocrErr,
          origNiah: r.nums[0],
          origVqa: vqaNums[0],
        },
      });
    }

    // Table 5: reasoning variants averaged across the same 7 rendering splits
    const t5 = sliceBetween(text, /Model\s+OCR Err\s+↓\s+NIAH Acc/, /Table\s+5:\s*Averaged results for reasoning/, 2500);
    const t5Left = t5.split(/\r?\n/).map((l) => l.slice(0, 82)).join('\n');
    const qwenM = t5Left.match(/Qwen3-VL-8B\s+(\d+\.\d+)\s*\([^)]+\)\s+(\d+\.\d+)\s*\([^)]+\)\s+(\d+\.\d+)\s*\([^)]+\)/);
    const colVals = [...t5Left.matchAll(/(\d+\.\d+)\s*\([+-−]\d+\.\d+\)/g)].map((m) => Number(m[1]));
    // Table 5 layout: row 1 (Qwen3-VL-8B) has 4 inline pairs; rows 2-3 (Kimi-VL-A3B, GLM-4.6V) print column-by-column
    if (qwenM && colVals.length === 12) {
      const triples: { model: string; setting?: string; ocrErr: number; niah: number; vqa: number }[] = [
        { model: 'Qwen3-VL-8B-Thinking', ocrErr: Number(qwenM[1]), niah: Number(qwenM[2]), vqa: Number(qwenM[3]) },
        { model: 'Kimi-VL-A3B-Thinking', ocrErr: colVals[4], niah: colVals[6], vqa: colVals[8] },
        { model: 'GLM-4.6V', setting: 'thinking', ocrErr: colVals[5], niah: colVals[7], vqa: colVals[9] },
      ];
      for (const t of triples) {
        const ocr = round(100 - t.ocrErr, 2);
        out.push({
          model: t.model,
          ...(t.setting ? { setting: t.setting } : {}),
          score: round((ocr + t.niah + t.vqa) / 3, 2),
          metrics: { ocr, niah: t.niah, vqa: t.vqa, ocrErr: t.ocrErr },
        });
      }
    }

    if (out.length < 13) throw new Error(`fico-vlm: expected >=13 rows, got ${out.length}`);
    return out;
  },
};

export default board;
