import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2026.eacl-long.62.pdf';

const MODELS = [
  'Llama-3.1-8B',
  'Llama-3.3-70B',
  'Qwen3-8B',
  'Mixtral-8x7B',
  'DeepSeek-R1-Distill-Llama-8B',
  'Gemini 2.5 Flash (snapshot unspecified)',
  'Claude 3.7 Sonnet',
];

const CAT_KEYS: [RegExp, string][] = [
  [/^Lexical\b/i, 'lexical'],
  [/^Semantic\b/i, 'semantic'],
  [/^Business\/Legal\b/i, 'businessLegal'],
  [/^Syntactic\b/i, 'syntactic'],
  [/^formatting\b/i, 'formatting'],
];

const board: Leaderboard = {
  benchmark: 'mosaic-instruction-compliance',
  static: 'paper',
  url: 'https://aclanthology.org/2026.eacl-long.62/',
  feed: FEED,
  terms: 'Table 6 from the MOSAIC EACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean Single Constraint Compliance (SCC) rate (%) averaged across all five constraint categories from Table 6, with per-category compliance in parts.',
  parts: {
    lexical: { name: 'Lexical Compliance', unit: '%' },
    semantic: { name: 'Semantic Compliance', unit: '%' },
    businessLegal: { name: 'Business/Legal Compliance', unit: '%' },
    syntactic: { name: 'Syntactic Compliance', unit: '%' },
    formatting: { name: 'Formatting Compliance', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Constraint\s+Llama-3\.1-8B\s+Llama-3\.3-70B/, /Table 6:\s*Single Constraint Compliance/, 2500);
    const perModel: Record<string, number>[] = MODELS.map(() => ({}));
    for (const line of sec.split(/\r?\n/)) {
      const trimmed = line.trim();
      const cat = CAT_KEYS.find(([re]) => re.test(trimmed));
      if (!cat) continue;
      const nums = (trimmed.match(/\d+\.\d{4}/g) ?? []).map(Number);
      if (nums.length !== MODELS.length) continue;
      for (let i = 0; i < MODELS.length; i++) {
        perModel[i][cat[1]] = round(nums[i] * 100, 2);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < MODELS.length; i++) {
      const m = perModel[i];
      const vals = CAT_KEYS.map(([, k]) => m[k]).filter((v): v is number => v !== undefined);
      if (vals.length !== 5) continue;
      rows.push({
        model: guardSnapshot(MODELS[i]),
        score: round(vals.reduce((a, b) => a + b, 0) / 5, 2),
        metrics: m,
      });
    }
    if (rows.length < 7) throw new Error('MOSAIC Table 6 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
