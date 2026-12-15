import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.emnlp-main.859.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2407.14044';

export default {
  benchmark: 'ecco-code-efficiency',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from ECCO (EMNLP 2024, Tables 2 and 6), licensed under CC BY 4.0.',
  parts: {
    edit_pass1: { name: 'History-Based Editing Pass@1', group: 'Few-Shot Editing', unit: '%', better: 'higher' },
    edit_mem_red: { name: 'Memory Reduction', group: 'Few-Shot Editing', unit: 'speedup', better: 'higher' },
    instruct_speedup: { name: 'Instruction-Prompting Speedup', group: 'Instruct Prompting', unit: 'speedup', better: 'higher' },
    nl_pass1: { name: 'NL Generation Pass@1', group: 'NL Generation', unit: '%', better: 'higher' },
  },
  headline:
    'Execution speedup (ratio, higher is better) under few-shot history-based code editing across six instruction-tuned models from Table 2 plus four matching base checkpoints from Table 6 of the ECCO paper (EMNLP 2024). Pass@1 correctness, memory reduction, and zero-shot instruction-prompting speedup are included in parts. Exact open-weight sizes follow Section 5.1, and undated GPT-4o is guarded.',
  aliases: {
    'StarCoder2-15B': 'starcoder-2-15b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec2 = sliceBetween(text, /History-based Editing\s+NL-instructed Generation/i, /Table 2:/i, 4000);
    const instNames = [
      'StarCoder2-15B-Instruct',
      'CodeGemma-7B-Instruct',
      'WizardCoder-13B-Python',
      'CodeLlama-13B-Instruct',
      'DeepSeekCoder-7B-v1.5-Instruct',
      'GPT-4o (snapshot unspecified)',
    ];
    const instRows: { setting: string; nums: number[] }[] = [];
    for (const line of sec2.split(/\r?\n/)) {
      const m = line.match(/\b(instruct|few-shot)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (!m) continue;
      instRows.push({ setting: m[1], nums: m.slice(2, 8).map(Number) });
    }
    if (instRows.length !== 12) throw new Error(`ecco-code-efficiency: expected 12 Table 2 rows, got ${instRows.length}`);

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < 6; i++) {
      const ins = instRows[i * 2];
      const fs = instRows[i * 2 + 1];
      rows.push({
        model: guardSnapshot(instNames[i]),
        score: fs.nums[1],
        metrics: {
          edit_pass1: fs.nums[0],
          edit_mem_red: fs.nums[2],
          instruct_speedup: ins.nums[1],
          nl_pass1: fs.nums[3],
        },
      });
    }

    const sec6 = sliceBetween(text, /Model\s+Version\s+pass@1\s+speedup\s+mem\.red\./i, /Table 6:/i, 2500);
    const baseNames = ['CodeLlama-13B', 'DeepSeekCoder-7B-v1.5', 'CodeGemma-7B', 'StarCoder2-15B'];
    const baseEntries: number[][] = [];
    for (const line of sec6.split(/\r?\n/)) {
      const m = line.match(/\bBase\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (!m) continue;
      baseEntries.push(m.slice(1, 4).map(Number));
    }
    if (baseEntries.length !== 4) throw new Error(`ecco-code-efficiency: expected 4 Table 6 Base rows, got ${baseEntries.length}`);
    for (let i = 0; i < 4; i++) {
      const [p1, sp, mem] = baseEntries[i];
      rows.push({
        model: baseNames[i],
        score: sp,
        metrics: { edit_pass1: p1, edit_mem_red: mem },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
