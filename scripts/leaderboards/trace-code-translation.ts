import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact model mapping from Table 12 (Appendix A.4); base models suffixed -Base to prevent base/instruct collisions
const MODEL_SPEC: Record<string, { model: string; setting?: string }> = {
  'Claude-4-Think': { model: 'Claude Sonnet 4', setting: 'thinking' },
  'Claude-4': { model: 'Claude Sonnet 4', setting: 'non-thinking' },
  'Claude-3.5': { model: 'Claude 3.5 Sonnet (snapshot unspecified)' },
  'DS-Reasoner': { model: 'DeepSeek-R1 (snapshot unspecified)' },
  'DS-V3.2': { model: 'DeepSeek-V3.2' },
  'Gemini-Pro': { model: 'Gemini 2.5 Pro (snapshot unspecified)' },
  'Gemini-Flash': { model: 'Gemini 2.5 Flash (snapshot unspecified)' },
  'GPT-4o': { model: 'GPT-4o (snapshot unspecified)' },
  'GPT-4o-Mini': { model: 'GPT-4o-mini (snapshot unspecified)' },
  'GPT-3.5-Turbo': { model: 'GPT-3.5-Turbo (snapshot unspecified)' },
  O3: { model: 'o3' },
  'O3-Mini': { model: 'o3-mini' },
  'CL-7B': { model: 'CodeLlama-7B-Base' },
  'CL-7B-Inst': { model: 'CodeLlama-7B-Instruct' },
  'CL-13B': { model: 'CodeLlama-13B-Base' },
  'CL-13B-Inst': { model: 'CodeLlama-13B-Instruct' },
  'CL-34B': { model: 'CodeLlama-34B-Base' },
  'CL-34B-Inst': { model: 'CodeLlama-34B-Instruct' },
  'DSC-6.7B': { model: 'DeepSeek-Coder-6.7B-Base' },
  'DSC-6.7B-Inst': { model: 'DeepSeek-Coder-6.7B-Instruct' },
  'DSC-33B': { model: 'DeepSeek-Coder-33B-Base' },
  'DSC-33B-Inst': { model: 'DeepSeek-Coder-33B-Instruct' },
  'QC-7B': { model: 'Qwen2.5-Coder-7B-Base' },
  'QC-7B-Inst': { model: 'Qwen2.5-Coder-7B-Instruct' },
  'QC-14B': { model: 'Qwen2.5-Coder-14B-Base' },
  'QC-14B-Inst': { model: 'Qwen2.5-Coder-14B-Instruct' },
  'QC-32B': { model: 'Qwen2.5-Coder-32B-Base' },
  'QC-32B-Inst': { model: 'Qwen2.5-Coder-32B-Instruct' },
};

// Task counts per direction from Section 3.4 (total = 1,000)
const WEIGHTS = [250, 141, 127, 148, 98, 236] as const;

const board: Leaderboard = {
  benchmark: 'trace-code-translation',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.140/',
  feed: 'https://aclanthology.org/2026.acl-long.140.pdf',
  terms: 'Tables 2, 12, and 15 from the TRACE paper at ACL 2026 (CC BY 4.0).',
  headline: 'Task-weighted overall Beyond efficiency score (mean of Beyond Execution Time BT and Beyond Peak Memory BM, 0 to 100 scale) across all 1,000 tasks in six translation directions from Table 15.',
  parts: {
    cppToJava: { name: 'C++ to Java', group: 'Direction' },
    cppToPy: { name: 'C++ to Python', group: 'Direction' },
    javaToCpp: { name: 'Java to C++', group: 'Direction' },
    javaToPy: { name: 'Java to Python', group: 'Direction' },
    pyToCpp: { name: 'Python to C++', group: 'Direction' },
    pyToJava: { name: 'Python to Java', group: 'Direction' },
  },
  stats: {
    passRate: { name: 'Functional Pass Rate', unit: '%', better: 'higher', note: 'Task-weighted percentage of translations passing all functional tests across 1,000 tasks.' },
    beyondTime: { name: 'Beyond Execution Time (BT)', unit: 'score', better: 'higher', note: 'Task-weighted Beyond Execution Time score (incorrect outputs scored 0) across 1,000 tasks.' },
    beyondMemory: { name: 'Beyond Peak Memory (BM)', unit: 'score', better: 'higher', note: 'Task-weighted Beyond Peak Memory score (incorrect outputs scored 0) across 1,000 tasks.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const t15 = sliceBetween(text, /Table\s+15:\s*Granular LLM efficiency performance/, /Java Source Code/, 12000);
    const [partA, partB] = t15.split(/Java→Py\s+Py→C\+\+\s+Py→Java/);
    if (!partA || !partB) throw new Error('trace-code-translation: Table 15 halves not found');

    const rowsA = parsePdfRows(partA, { minNums: 15, maxNums: 15 });
    const rowsB = parsePdfRows(partB, { minNums: 15, maxNums: 15 });
    const mapB = new Map(rowsB.map((r) => [cleanCell(r.label), r.nums]));

    const out: LeaderboardRow[] = [];
    for (const ra of rowsA) {
      const key = cleanCell(ra.label);
      if (isRefRow(key)) continue;
      const nb = mapB.get(key);
      if (!nb) continue;
      const na = ra.nums;
      const dirs = [
        [na[0], na[1], na[2]],   // C++->Java
        [na[5], na[6], na[7]],   // C++->Py
        [na[10], na[11], na[12]], // Java->C++
        [nb[0], nb[1], nb[2]],   // Java->Py
        [nb[5], nb[6], nb[7]],   // Py->C++
        [nb[10], nb[11], nb[12]], // Py->Java
      ];
      let wPass = 0;
      let wBt = 0;
      let wBm = 0;
      for (let i = 0; i < 6; i++) {
        wPass += dirs[i][0] * WEIGHTS[i];
        wBt += dirs[i][1] * WEIGHTS[i];
        wBm += dirs[i][2] * WEIGHTS[i];
      }
      const passRate = round(wPass / 1000, 1);
      const beyondTime = round(wBt / 1000, 1);
      const beyondMemory = round(wBm / 1000, 1);
      const spec = MODEL_SPEC[key];
      const model = spec ? spec.model : guardSnapshot(key);
      out.push({
        model,
        ...(spec?.setting ? { setting: spec.setting } : {}),
        score: round((beyondTime + beyondMemory) / 2, 2),
        metrics: {
          cppToJava: round((dirs[0][1] + dirs[0][2]) / 2, 2),
          cppToPy: round((dirs[1][1] + dirs[1][2]) / 2, 2),
          javaToCpp: round((dirs[2][1] + dirs[2][2]) / 2, 2),
          javaToPy: round((dirs[3][1] + dirs[3][2]) / 2, 2),
          pyToCpp: round((dirs[4][1] + dirs[4][2]) / 2, 2),
          pyToJava: round((dirs[5][1] + dirs[5][2]) / 2, 2),
          passRate,
          beyondTime,
          beyondMemory,
        },
      });
    }
    if (out.length !== 28) throw new Error(`trace-code-translation: expected 28 rows, got ${out.length}`);
    return out;
  },
};

export default board;
