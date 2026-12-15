import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, round } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-acl.1529/';
const PDF_URL = 'https://aclanthology.org/2026.findings-acl.1529.pdf';

const MODEL_MAP: Record<string, string> = {
  'Qwen3-14B': 'Qwen3-14B',
  'Ministral-3-14B': 'Ministral-3-14B-Instruct-2512',
  'Nemotron3-Nano-30B': 'Nemotron 3 Nano 30B-A3B',
  'Llama-4-Maverick-Instruct': 'Llama 4 Maverick',
  'Qwen3-235B-Instruct': 'Qwen3-235B-A22B-Instruct-2507',
  'DeepSeek-V3.2': 'DeepSeek-V3.2',
  'MiMo-V2-Flash': 'MiMo-V2-Flash',
  'QwQ-32B': 'QwQ-32B',
  'Grok-4.1-Fast': 'Grok 4.1 Fast',
  'Claude-Sonnet-4.5': 'Claude Sonnet 4.5',
  'OpenAI o4-mini': 'o4-mini',
  'OpenAI GPT-5.1': 'GPT-5.1',
  'Gemini-3-Flash': 'Gemini 3 Flash',
};

const board: Leaderboard = {
  benchmark: 'nlco',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Table 2 from Findings of ACL 2026 (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean exact-optimality accuracy (%) across Set-S, Set-M, and Set-L difficulty tiers from Table 2, with per-tier accuracy in parts and feasibility rate (AFR), optimality gap (ALOG), and token usage in stats.',
  parts: {
    setS: { name: 'Set-S (Small)', group: 'Difficulty tier', note: 'Exact-optimality accuracy (%) on small combinatorial optimization instances (Table 2).' },
    setM: { name: 'Set-M (Medium)', group: 'Difficulty tier', note: 'Exact-optimality accuracy (%) on medium combinatorial optimization instances (Table 2).' },
    setL: { name: 'Set-L (Large)', group: 'Difficulty tier', note: 'Exact-optimality accuracy (%) on large combinatorial optimization instances (Table 2).' },
  },
  stats: {
    afr: { name: 'Average Feasibility Rate', unit: '%', better: 'higher', note: 'Mean Average Feasibility Rate (AFR) across Set-S, Set-M, and Set-L (Table 2).' },
    afrSetS: { name: 'AFR (Set-S)', unit: '%', better: 'higher', note: 'Average Feasibility Rate on Set-S (Table 2).' },
    afrSetM: { name: 'AFR (Set-M)', unit: '%', better: 'higher', note: 'Average Feasibility Rate on Set-M (Table 2).' },
    afrSetL: { name: 'AFR (Set-L)', unit: '%', better: 'higher', note: 'Average Feasibility Rate on Set-L (Table 2).' },
    alog: { name: 'Average Log Optimality Gap', unit: 'score', better: 'lower', note: 'Mean Average Log Optimality Gap (ALOG) across Set-S, Set-M, and Set-L (Table 2).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t2Sec = sliceBetween(text, /Set-S\s+Set-M\s+Set-L/i, /Table\s+2:\s+Performance on NLCO across three difficulty tiers/i, 6000);

    const rows: LeaderboardRow[] = [];
    for (const line of t2Sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z0-9. -]+?)(\s*\(reasoning\))?\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+)\s*$/,
      );
      if (!m) continue;
      const baseName = m[1].trim();
      const isReasoning = Boolean(m[2]);
      const model = MODEL_MAP[baseName] ?? baseName;
      const nums = m.slice(3).map(Number);
      // Set-S: [0:AFR, 1:Acc, 2:ALOG, 3:tok], Set-M: [4..7], Set-L: [8..11]
      const accAvg = round((nums[1] + nums[5] + nums[9]) / 3, 2);
      const afrAvg = round((nums[0] + nums[4] + nums[8]) / 3, 2);
      const alogAvg = round((nums[2] + nums[6] + nums[10]) / 3, 4);
      const meanTok = Math.round((nums[3] + nums[7] + nums[11]) / 3);
      rows.push({
        model,
        ...(isReasoning ? { setting: 'reasoning' } : {}),
        score: accAvg,
        tokens: meanTok,
        metrics: {
          setS: nums[1],
          setM: nums[5],
          setL: nums[9],
          afr: afrAvg,
          afrSetS: nums[0],
          afrSetM: nums[4],
          afrSetL: nums[8],
          alog: alogAvg,
        },
      });
    }

    if (rows.length !== 16) {
      throw new Error(`nlco: expected 16 rows in Table 2, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
