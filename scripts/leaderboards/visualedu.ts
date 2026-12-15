import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.889.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.findings-emnlp.889/';

export default {
  benchmark: 'visualedu',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from VisualEDU (ACL Anthology 2025.findings-emnlp.889, Table 2), licensed under CC BY 4.0.',
  stats: {
    ser: { name: 'Step Execution Rate', unit: '%', better: 'higher' },
    ihr: { name: 'Internal Hallucination Resistance', unit: '%', better: 'higher' },
    uc: { name: 'Upstream Completion', unit: '%', better: 'higher' },
    cc: { name: 'Code Correctness', unit: '%', better: 'higher' },
    va: { name: 'Visual Accuracy', unit: '%', better: 'higher' },
    aesthetic: { name: 'Aesthetic Score', unit: '%', better: 'higher' },
  },
  headline:
    'Overall VisualEDU score (Table 2, scaled from 0..1 to 0..100%) from ACL Anthology 2025.findings-emnlp.889, combining Logic Pass Rate, Feedback Effectiveness, and Aesthetic Score. Exact model checkpoints follow Appendix C (GPT-4o-2024-11-20, Grok-2-vision-1212, Gemini-2.5-pro-exp-03-25, Claude-3-7-Sonnet-20250219), while undated GPT-4o-mini is guarded.',
  aliases: {
    'Qwen2.5-VL-72B-Instruct': 'qwen2-5-vl-72b',
    'Qwen2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
    'Llama-3.2-90B-Vision-Instruct': 'llama-3-2-90b',
    'Llama-3.2-11B-Vision-Instruct': 'llama-3-2-11b',
    'Claude-3-7-Sonnet-20250219': 'claude-3-7-sonnet',
    'Gemini-2.5-pro-exp-03-25': 'gemini-2-5-pro-mar-2025',
    'GPT-4o-2024-11-20': 'gpt-4o-nov-2024',
    'grok-2-vision-1212': 'grok-2-vision-1212',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /LPR\s+FE[\s\S]{0,200}?SER\s+IHR\s+UC\s+CC\s+VA/i,
      /Table 2:\s*Performance of various VLMs on the VisualEDU benchmark/i,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s*$/,
      );
      if (!m) continue;
      let model = m[1].trim();
      if (/^(?:Category|Open-weight|Proprietary|SER|LPR)/i.test(model)) continue;
      const [ser, ihr, uc, cc, va, asScore, overall] = m.slice(2, 9).map(Number);
      if (/^GPT-4o-11-20$/i.test(model)) model = 'GPT-4o-2024-11-20';
      else if (/^Grok2-vision$/i.test(model)) model = 'grok-2-vision-1212';
      rows.push({
        model: guardSnapshot(model),
        score: round(overall * 100, 2),
        metrics: {
          ser: round(ser * 100, 2),
          ihr: round(ihr * 100, 2),
          uc: round(uc * 100, 2),
          cc: round(cc * 100, 2),
          va: round(va * 100, 2),
          aesthetic: round(asScore * 100, 2),
        },
      });
    }
    if (rows.length !== 9) throw new Error(`visualedu: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
