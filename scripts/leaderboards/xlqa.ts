import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.1466.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2508.16139';

const LANG_KEYS: Record<string, string> = {
  en: 'en',
  ar: 'ar',
  he: 'he',
  ja: 'ja',
  ru: 'ru',
  ko: 'ko',
  zh_cn: 'zh_cn',
  vi: 'vi',
};

const MODEL_COLS = [
  { name: 'Gemma 3 12B', idx: 1 },
  { name: 'Qwen3 14B', idx: 2 },
  { name: 'Llama 3.1 8B', idx: 3 },
  { name: 'EXAONE 3.0 7.8B Instruct', idx: 4 },
];

export default {
  benchmark: 'xlqa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from XLQA (ACL Anthology 2025.emnlp-main.1466, Table 1), licensed under CC BY 4.0.',
  parts: {
    en: { name: 'English', group: 'Language', unit: '%', better: 'higher' },
    ar: { name: 'Arabic', group: 'Language', unit: '%', better: 'higher' },
    he: { name: 'Hebrew', group: 'Language', unit: '%', better: 'higher' },
    ja: { name: 'Japanese', group: 'Language', unit: '%', better: 'higher' },
    ru: { name: 'Russian', group: 'Language', unit: '%', better: 'higher' },
    ko: { name: 'Korean', group: 'Language', unit: '%', better: 'higher' },
    zh_cn: { name: 'Chinese (Simplified)', group: 'Language', unit: '%', better: 'higher' },
    vi: { name: 'Vietnamese', group: 'Language', unit: '%', better: 'higher' },
  },
  stats: {
    em: { name: 'Exact Match', unit: '%', better: 'higher' },
  },
  headline:
    'Average token F1 (%) across all eight languages in Table 1 of the XLQA paper (ACL Anthology 2025.emnlp-main.1466), alongside Exact Match and per-language F1 scores. Oracle LM (GPT-4.1 with web search used in benchmark construction) is excluded.',
  aliases: {
    'Gemma 3 12B': 'gemma-3-12b',
    'Qwen3 14B': 'qwen3-14b',
    'Llama 3.1 8B': 'llama-3-1-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Lang\s+Oracle LM\s+Gemma3 12B\s+Qwen3 14B/i,
      /Table 1:\s*Results of the base models on the XLQA benchmark/i,
      3000,
    );
    const byLang = new Map<string, number[]>();
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([a-z_]+|Avg\.?)\s+((?:\d+\.\d+\s+){9}\d+\.\d+)\s*$/i);
      if (!m) continue;
      const key = cleanCell(m[1]).toLowerCase();
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length === 10) byLang.set(key, nums);
    }
    const avgRow = byLang.get('avg.') ?? byLang.get('avg');
    if (!avgRow) throw new Error('xlqa: Avg. row not found in Table 1');

    const rows: LeaderboardRow[] = MODEL_COLS.map(({ name, idx }) => {
      const metrics: Record<string, number> = {
        em: avgRow[idx * 2],
      };
      for (const [lang, key] of Object.entries(LANG_KEYS)) {
        const lrow = byLang.get(lang);
        if (lrow) metrics[key] = lrow[idx * 2 + 1];
      }
      return {
        model: guardSnapshot(name),
        score: avgRow[idx * 2 + 1],
        metrics,
      };
    });
    if (rows.length !== 4) throw new Error(`xlqa: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
