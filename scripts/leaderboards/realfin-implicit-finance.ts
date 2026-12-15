import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Model names from Table 10 of the paper
const TABLE3_MODELS = [
  'GPT-5.1-mini',
  'Gemini 2.5 Flash (snapshot unspecified)',
  'Claude 3.5 Sonnet (snapshot unspecified)',
  'DeepSeek-V3 (snapshot unspecified)',
  'Qwen3-Max',
  'XuanYuan3-70B',
  'Fin-R1-7B',
  'CFGPT2-7B',
  'DISC-FinLLM-13B',
  'FinGPT-7B',
];

const TABLE2_MAP: Record<string, string> = {
  'DeepSeek-R1': 'DeepSeek-R1 (snapshot unspecified)',
  'GPT-5.2-series': 'GPT-5.2',
  'GPT-OSS-20B': 'gpt-oss-20b',
  'GPT-OSS-120B': 'gpt-oss-120b',
  'DianJin-R1-32B': 'DianJin-R1-32B',
};

function makeRow(model: string, enO: number, enR: number, zhO: number, zhR: number): LeaderboardRow {
  return {
    model,
    score: round((enO + enR + zhO + zhR) / 4, 2),
    metrics: {
      enOriginal: enO,
      enRevised: enR,
      zhOriginal: zhO,
      zhRevised: zhR,
      enCfa: round((enO + enR) / 2, 2),
      zhCpa: round((zhO + zhR) / 2, 2),
      original: round((enO + zhO) / 2, 2),
      revised: round((enR + zhR) / 2, 2),
    },
  };
}

const board: Leaderboard = {
  benchmark: 'realfin-implicit-finance',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1255/',
  feed: 'https://aclanthology.org/2026.findings-acl.1255.pdf',
  terms: 'Tables 2 and 3 from the RealFin paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Unweighted mean accuracy across English CFA Original, English CFA Revised (missing-premise), Chinese CPA Original, and Chinese CPA Revised splits on RealFin.',
  parts: {
    enOriginal: { name: 'English CFA Original', group: 'Split' },
    enRevised: { name: 'English CFA Revised', group: 'Split' },
    zhOriginal: { name: 'Chinese CPA Original', group: 'Split' },
    zhRevised: { name: 'Chinese CPA Revised', group: 'Split' },
    enCfa: { name: 'English CFA', group: 'Language' },
    zhCpa: { name: 'Chinese CPA', group: 'Language' },
    original: { name: 'Original (Full Premise)', group: 'Condition' },
    revised: { name: 'Revised (Missing Premise)', group: 'Condition' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const rows: LeaderboardRow[] = [];

    // Table 2: 5 reasoning-enhanced models (right column next to Table 1)
    const sec2 = sliceBetween(text, /En\s+CFA\s+Zh\s+CPA/, /Table\s+2:\s*Accuracy/, 2500);
    for (const line of sec2.split(/\r?\n/)) {
      const m = line.match(
        /(DeepSeek-R1|GPT-5\.2-series|GPT-OSS-20B|GPT-OSS-120B|DianJin-R1-32B)\s+(?:–|\d+B)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/,
      );
      if (!m) continue;
      const key = cleanCell(m[1]);
      rows.push(makeRow(TABLE2_MAP[key] ?? guardSnapshot(key), Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])));
    }

    // Table 3: 10 general and financial models (All rows for English CFA and Chinese CPA)
    const sec3 = sliceBetween(text, /General Models\s+Financial Models/, /Table\s+3:\s*Accuracy/, 4500);
    const allLines = sec3
      .split(/\r?\n/)
      .filter((l) => /^\s*All\s+/.test(l))
      .map((l) => l.replace(/^\s*All\s+/, '').trim().split(/\s+/));
    if (allLines.length < 2) throw new Error(`RealFin Table 3 expected 2 All lines, got ${allLines.length}`);
    const enTokens = allLines[0];
    const zhTokens = allLines[1];

    // Skip FinGPT-7B (index 9) because Chinese CPA is missing (–)
    for (let i = 0; i < 9; i++) {
      const enO = Number(enTokens[i * 2]);
      const enR = Number(enTokens[i * 2 + 1]);
      const zhO = Number(zhTokens[i * 2]);
      const zhR = Number(zhTokens[i * 2 + 1]);
      if (![enO, enR, zhO, zhR].every(Number.isFinite)) continue;
      rows.push(makeRow(TABLE3_MODELS[i], enO, enR, zhO, zhR));
    }

    if (rows.length < 14) throw new Error(`RealFin parsed only ${rows.length} bilingual models`);
    return rows;
  },
};

export default board;
