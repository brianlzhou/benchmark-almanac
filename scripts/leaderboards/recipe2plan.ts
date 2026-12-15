import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.229.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2503.02238';

export default {
  benchmark: 'recipe2plan',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Recipe2Plan (EMNLP 2025 Findings, Table 3 non-oracle ReAct), licensed under CC BY 4.0.',
  harnesses: 'system',
  parts: {
    tc_progress: { name: 'Progress w/ Time Constraints', group: 'With Time Constraints', unit: '%', better: 'higher' },
    tc_r_efficiency: { name: 'Relative Efficiency w/ Time Constraints', group: 'With Time Constraints', unit: '%', better: 'higher' },
    tc_sxe: { name: 'Multitasking Score (S x E) w/ Time Constraints', group: 'With Time Constraints', unit: '%', better: 'higher' },
    no_tc_success: { name: 'Success w/o Time Constraints', group: 'Without Time Constraints', unit: '%', better: 'higher' },
    no_tc_progress: { name: 'Progress w/o Time Constraints', group: 'Without Time Constraints', unit: '%', better: 'higher' },
    no_tc_r_efficiency: { name: 'Relative Efficiency w/o Time Constraints', group: 'Without Time Constraints', unit: '%', better: 'higher' },
    no_tc_sxe: { name: 'Multitasking Score (S x E) w/o Time Constraints', group: 'Without Time Constraints', unit: '%', better: 'higher' },
  },
  headline:
    'Success rate (%) with time constraints on Recipe2Plan from the non-oracle ReAct section of Table 3 in the EMNLP 2025 Findings paper. Higher is better. Oracle constraint ablations (ReAct + Oracle and Table 4 Open-Loop + Oracle) are excluded. Appendix C.3 specifies Instruct open-weight checkpoints plus gpt-4o-2024-08-06, gpt-4o-mini-2024-07-18, and Gemini-1.5-Pro-002.',
  aliases: {
    'GPT-4o (2024-08-06)': 'gpt-4o-aug-2024',
    'GPT-4o-mini (2024-07-18)': 'gpt-4o-mini',
    'Gemini-1.5-Pro-002': 'gemini-1-5-pro-sept-2024',
    'Qwen2.5-7B': 'qwen2-5-7b',
    'Qwen2.5-32B': 'qwen2-5-32b',
    'Qwen2.5-72B': 'qwen2-5-72b',
    'Llama-3.1-8B': 'llama-3-1-8b',
    'Llama-3.1-70B': 'llama-3-1-70b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const rows: LeaderboardRow[] = [];

    const sec3 = sliceBetween(text, /Open-Source Models[\s\S]{0,120}Qwen2\.5-7B/i, /Table 3:/i, 6000);
    for (const line of sec3.split(/\r?\n/)) {
      if (/ReAct\s*\+\s*Oracle/i.test(line)) break;
      const parsed = parsePdfRows(line, { minNums: 8, maxNums: 8, skipRe: /^Heuristics$/i });
      if (parsed.length !== 1) continue;
      const r = parsed[0];
      const [noSucc, noProg, noEff, noSxe, tcSucc, tcProg, tcEff, tcSxe] = r.nums;
      let model = r.label;
      if (/^GPT-4o$/i.test(model)) model = 'GPT-4o (2024-08-06)';
      else if (/^GPT-4o-mini$/i.test(model)) model = 'GPT-4o-mini (2024-07-18)';
      else if (/^Gemini-1\.5-Pro$/i.test(model)) model = 'Gemini-1.5-Pro-002';
      rows.push({
        model,
        harness: 'ReAct',
        score: tcSucc,
        metrics: {
          tc_progress: tcProg,
          tc_r_efficiency: tcEff,
          tc_sxe: tcSxe,
          no_tc_success: noSucc,
          no_tc_progress: noProg,
          no_tc_r_efficiency: noEff,
          no_tc_sxe: noSxe,
        },
      });
    }

    if (rows.length !== 8) throw new Error(`recipe2plan: expected 8 non-oracle ReAct rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
