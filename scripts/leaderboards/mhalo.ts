import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-acl.478.pdf';

const MODEL_MAP: Record<string, string> = {
  'MINICPM-V 2.6': 'MiniCPM-V 2.6',
  'INTERNVL2-LLAMA3-76B': 'InternVL2-Llama3-76B',
  'LLAMA-3.2-90B-VISION-INSTRUCT': 'Llama-3.2-90B-Vision-Instruct',
  'QWEN-VL-MAX': 'Qwen-VL-Max (snapshot unspecified)',
  'ABAB7-CHAT-PREVIEW': 'abab7-chat-preview',
  'GLM-4V-PLUS': 'GLM-4V-Plus',
  'CLAUDE-3.5-SONNET': 'Claude 3.5 Sonnet (snapshot unspecified)',
  'GEMINI-1.5-PRO': 'Gemini 1.5 Pro (snapshot unspecified)',
  'GPT-4O': 'GPT-4o (snapshot unspecified)',
  'HALODET-4B': 'HaloDet-4B',
};

function normSmallCaps(s: string): string {
  return s
    .replace(/\bM\s+INI\s+CPM-V/i, 'MINICPM-V')
    .replace(/\bI\s+NTERN\s+VL2-L\s+LAMA\s*3-76B/i, 'INTERNVL2-LLAMA3-76B')
    .replace(/\bL\s+LAMA\s*-3\.2-90B-V\s+ISION\s*-I\s+NSTRUCT/i, 'LLAMA-3.2-90B-VISION-INSTRUCT')
    .replace(/\bQ\s+WEN\s*-VL-M\s+AX/i, 'QWEN-VL-MAX')
    .replace(/\bA\s+BAB\s*7-C\s+HAT-P\s+REVIEW/i, 'ABAB7-CHAT-PREVIEW')
    .replace(/\bGLM-4V-P\s+LUS/i, 'GLM-4V-PLUS')
    .replace(/\bC\s+LAUDE\s*-3\.5-S\s+ONNET/i, 'CLAUDE-3.5-SONNET')
    .replace(/\bG\s+EMINI\s*-1\.5-P\s+RO/i, 'GEMINI-1.5-PRO')
    .replace(/\bGPT-4\s+O/i, 'GPT-4O')
    .replace(/\bH\s+ALO\s+D\s+ET-4B/i, 'HALODET-4B')
    .replace(/\s+/g, ' ')
    .trim();
}

const board: Leaderboard = {
  benchmark: 'mhalo',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-acl.478/',
  feed: FEED,
  terms: 'Table 3 from the MHALO Findings of ACL 2025 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Average span-overlap hallucination detection F1_IoU (%) across five multimodal subsets from Table 3, with F1_M and instruction-following rate (IF) in stats.',
  stats: {
    avgF1M: { name: 'Average F1_M', unit: '%' },
    avgIf: { name: 'Average Instruction Following (IF)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Open-Source Evaluation Models/, /Table 3:\s*The overall performance/, 8000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s*]+?)\s+((?:\d+\.\d{2}\s+){17}\d+\.\d{2})\s*$/);
      if (!m) continue;
      let raw = normSmallCaps(m[1]);
      if (isRefRow(raw)) continue;
      const isAtj = raw.endsWith('*');
      if (isAtj) raw = raw.slice(0, -1).trim();
      const mapped = MODEL_MAP[raw.toUpperCase()];
      if (!mapped) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      rows.push({
        model: guardSnapshot(mapped),
        ...(isAtj ? { setting: 'Analyze-then-Judge' } : {}),
        score: nums[16],
        metrics: { avgF1M: nums[15], avgIf: nums[17] },
      });
    }
    if (rows.length < 13) throw new Error('MHALO Table 3 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
