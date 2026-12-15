import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://arxiv.org/pdf/2511.07127';
const PAPER_URL = 'https://arxiv.org/abs/2511.07127';

export default {
  benchmark: 'react-llm',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from ReACT-LLM (arXiv:2511.07127, Table 1).',
  parts: {
    inHospDeath: { name: 'In-Hospital Death AUROC', group: 'MIMIC-III Tasks', unit: 'score', better: 'higher' },
    readmit30: { name: '30-Day Readmission AUROC', group: 'MIMIC-III Tasks', unit: 'score', better: 'higher' },
    multiIcu: { name: 'Multiple ICU Stays AUROC', group: 'MIMIC-III Tasks', unit: 'score', better: 'higher' },
    sepsisIcu: { name: 'Sepsis ICU AUROC', group: 'MIMIC-III Tasks', unit: 'score', better: 'higher' },
    akiIcu: { name: 'AKI ICU AUROC', group: 'MIMIC-III Tasks', unit: 'score', better: 'higher' },
    los: { name: 'Length of Stay AUROC', group: 'MIMIC-III Tasks', unit: 'score', better: 'higher' },
    earlyIcu: { name: 'Early ICU Admission AUROC', group: 'MIMIC-III Tasks', unit: 'score', better: 'higher' },
  },
  stats: {
    meanAuprc: { name: 'Mean AUPRC', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean AUROC (0 to 1 scale, higher is better) averaged across all seven clinical prediction tasks on MIMIC-III (InHospDeath, Readmit30, MultiICU, SepsisICU, AKIICU, LOS, EarlyICU) for all 15 evaluated LLMs in Table 1 of the ReACT-LLM paper (arXiv:2511.07127), with per-task AUROC in parts and mean AUPRC in stats. Traditional ML baselines are excluded, and undated multi-snapshot APIs and bare Qwen3-235B/Claude-4/Gemini-2 labels are guarded.',
  aliases: {
    'Qwen3-14b': 'qwen3-14b',
    'Qwen3-8b': 'qwen3-8b',
    'Llama-3.1-405b': 'llama-3-1-405b',
    'Claude-3.5-Haiku': 'claude-3-5-haiku',
    o1: 'o1',
    'o3-mini': 'o3-mini',
    'Claude-3.7-Sonnet': 'claude-3-7-sonnet',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Open-source Large Language Models/i,
      /Table 1:\s*Baseline performance of LLMs/i,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+((?:0\.\d+\s+){13}0\.\d+)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 14) continue;
      const rocs = [nums[0], nums[2], nums[4], nums[6], nums[8], nums[10], nums[12]];
      const prcs = [nums[1], nums[3], nums[5], nums[7], nums[9], nums[11], nums[13]];
      const meanRoc = round(rocs.reduce((a, b) => a + b, 0) / rocs.length, 4);
      const meanAuprc = round(prcs.reduce((a, b) => a + b, 0) / prcs.length, 4);

      let model = raw;
      if (/^GPT-o1$/i.test(raw)) model = 'o1';
      else if (/^GPT-o3-mini$/i.test(raw)) model = 'o3-mini';
      else if (/^Qwen3-235b$/i.test(raw)) model = 'Qwen3-235B-A22B (snapshot unspecified)';
      else if (/^Claude-4$/i.test(raw)) model = 'Claude 4 (tier unspecified)';
      else if (/^Gemini-2-Pro$/i.test(raw)) model = 'Gemini 2.0 Pro (snapshot unspecified)';
      else model = guardSnapshot(raw);

      rows.push({
        model,
        score: meanRoc,
        metrics: {
          inHospDeath: rocs[0],
          readmit30: rocs[1],
          multiIcu: rocs[2],
          sepsisIcu: rocs[3],
          akiIcu: rocs[4],
          los: rocs[5],
          earlyIcu: rocs[6],
          meanAuprc,
        },
      });
    }
    if (rows.length !== 15) throw new Error(`react-llm: expected 15 LLM rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
