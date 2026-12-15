import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.1158.pdf';

// Exact checkpoints verified in Table 14 (Model cards).
// GPT-4o is omitted from Table 14 with no date stamp, so guardSnapshot keeps it unmatched.
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Llama-3-8B-Instruct': { model: 'Llama-3-8B-Instruct' },
  'DS-R1-Distil-LLaMA-8B': { model: 'DeepSeek-R1-Distill-Llama-8B' },
  'Gemma-2-9b-it': { model: 'gemma-2-9b-it' },
  'Qwen-14B-Instruct': { model: 'Qwen2.5-14B' },
  'DS-R1-Distil-Qwen-14B': { model: 'DeepSeek-R1-Distill-Qwen-14B' },
  'Llama-4-Scout-17B-16E-Instruct': { model: 'Llama-4-Scout-17B-16E-Instruct' },
  'Llama-3.3-70B-Instruct': { model: 'Llama-3.3-70B-Instruct' },
  'Gemini 2.0 Flash': { model: 'Gemini 2.0 Flash (Feb 2025)' },
  'Gemini 2.5 Flash': { model: 'Gemini 2.5 Flash (Apr 2025)', setting: 'thinking' },
  'Gemini 2.5 Flash (w/o thinking)': { model: 'Gemini 2.5 Flash (Apr 2025)', setting: 'non-thinking' },
  'Mistral-Large-Instruct-2411': { model: 'Mistral Large 2 (Nov 2024)' },
  'Claude 3.5 Sonnet': { model: 'Claude 3.5 Sonnet (October 2024)' },
};

const board: Leaderboard = {
  benchmark: 'heal-embodied',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.1158/',
  feed: FEED,
  terms: 'Table 1 from the HEAL Findings of EMNLP 2025 paper (2025.findings-emnlp.1158, ACL Anthology, CC BY 4.0).',
  headline: 'Mean CHAIR object hallucination rate (CO, %, lower is better) averaged across all four hallucination probing modifications in VirtualHome and BEHAVIOR from Table 1, with per-environment probing CO in parts and base CO, probing CS, and probing PO in stats.',
  parts: {
    virtualhome: { name: 'VirtualHome Probing CO', better: 'lower' },
    behavior: { name: 'BEHAVIOR Probing CO', better: 'lower' },
  },
  stats: {
    baseCo: { name: 'Base Prompt Object Hallucination (CO)', unit: '%', better: 'lower' },
    probingCs: { name: 'Probing State Hallucination (CS)', unit: '%', better: 'lower' },
    probingPo: { name: 'Probing Object Hallucination (POPE)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Table 1:\s*CHAIR for object/,
      /Although used for visual grounding/,
      7000,
    );

    const byModel = new Map<string, { vh?: number[]; bh?: number[] }>();
    const order: string[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const m = rawLine.match(
        /^\s*(?:[A-Z]\s+)?(.+?)\s{2,}((?:\d+(?:\.\d+)?\s+){13}\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const label = cleanCell(m[1]);
      if (!label || /^(Env|Models|Base Prompt)/i.test(label)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 14 || nums.some((n) => !Number.isFinite(n))) continue;
      let rec = byModel.get(label);
      if (!rec) {
        rec = {};
        byModel.set(label, rec);
        order.push(label);
      }
      if (!rec.vh) rec.vh = nums;
      else if (!rec.bh) rec.bh = nums;
    }

    const rows: LeaderboardRow[] = [];
    for (const label of order) {
      const rec = byModel.get(label)!;
      if (!rec.vh || !rec.bh) continue;
      // 14 cols: [0]Base_CO, [1]Base_CS, [2]Dist_CO, [3]Dist_CS, [4]Dist_PO,
      //          [5]Rem_CO, [6]Rem_CS, [7]Rem_PO, [8]Syn_CO, [9]Syn_CS, [10]Syn_PO,
      //          [11]Con_CO, [12]Con_CS, [13]Con_PO
      const vhCo = round((rec.vh[2] + rec.vh[5] + rec.vh[8] + rec.vh[11]) / 4, 2);
      const bhCo = round((rec.bh[2] + rec.bh[5] + rec.bh[8] + rec.bh[11]) / 4, 2);
      const meanCo = round((vhCo + bhCo) / 2, 2);
      const baseCo = round((rec.vh[0] + rec.bh[0]) / 2, 2);
      const probingCs = round(
        (rec.vh[3] + rec.vh[6] + rec.vh[9] + rec.vh[12] + rec.bh[3] + rec.bh[6] + rec.bh[9] + rec.bh[12]) / 8,
        2,
      );
      const probingPo = round(
        (rec.vh[4] + rec.vh[7] + rec.vh[10] + rec.vh[13] + rec.bh[4] + rec.bh[7] + rec.bh[10] + rec.bh[13]) / 8,
        2,
      );
      const mapped = MODEL_MAP[label];
      rows.push({
        model: mapped ? mapped.model : guardSnapshot(label),
        ...(mapped?.setting ? { setting: mapped.setting } : {}),
        score: meanCo,
        metrics: {
          virtualhome: vhCo,
          behavior: bhCo,
          baseCo,
          probingCs,
          probingPo,
        },
      });
    }
    if (rows.length < 13) throw new Error(`heal-embodied: expected 13 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
