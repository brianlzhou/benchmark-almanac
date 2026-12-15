import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const MODELS = [
  'Llama-3.1-8B-Instruct',
  'Llama-3.2-1B-Instruct',
  'Llama-3.2-3B-Instruct',
  'Gemma-3-1B-IT',
  'Gemma-3-4B-IT',
  'Gemma-3-12B-IT',
  'Qwen2.5-1.5B-Instruct',
  'Qwen2.5-7B-Instruct',
  'Qwen2.5-14B-Instruct',
] as const;

const LANG_KEYS: Record<string, string> = {
  Assamese: 'assamese',
  Bengali: 'bengali',
  Dogri: 'dogri',
  Gujarati: 'gujarati',
  Hindi: 'hindi',
  Kannada: 'kannada',
  Konkani: 'konkani',
  Maithili: 'maithili',
  Malayalam: 'malayalam',
  Marathi: 'marathi',
  Nepali: 'nepali',
  Odia: 'odia',
  Punjabi: 'punjabi',
  Sanskrit: 'sanskrit',
  Sindhi: 'sindhi',
  Tamil: 'tamil',
  Telugu: 'telugu',
  Urdu: 'urdu',
};

function parseIndicTable(section: string): { english?: number[]; byLang: Map<string, number[]> } {
  const lines = section.split(/\r?\n/);
  let english: number[] | undefined;
  const byLang = new Map<string, number[]>();
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const em = line.match(/^\s*English\s+Baseline\s+((?:\d+\.\d+\s*){9})$/);
    if (em) {
      english = em[1].trim().split(/\s+/).map(Number);
      continue;
    }
    const bm = line.match(/^\s*Baseline\s+((?:\d+\.\d+\s*){9})$/);
    if (!bm) continue;
    const nums = bm[1].trim().split(/\s+/).map(Number);
    let lang: string | undefined;
    for (let j = i; j < Math.min(i + 7, lines.length); j++) {
      const lm = lines[j].match(/^\s*([A-Z][a-z]+)\s+(?:Baseline|2Step|1Step|TinT)/);
      if (lm && lm[1] in LANG_KEYS) {
        lang = lm[1];
        break;
      }
    }
    if (lang) byLang.set(lang, nums);
  }
  return { english, byLang };
}

const board: Leaderboard = {
  benchmark: 'indicklar',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1655/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.1655.pdf',
  terms: 'Tables 3, 13, and 14 from the IndicKLAR paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Unweighted mean 3-shot Baseline factual accuracy (%) across all 18 scheduled Indian languages from Table 13.',
  aliases: {
    'Llama-3.2-1B-Instruct': 'llama-3-2-1b',
    'Qwen2.5-1.5B-Instruct': 'qwen2-5-1-5b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
  },
  parts: Object.fromEntries(
    Object.entries(LANG_KEYS).map(([name, key]) => [key, { name, group: 'Language' }]),
  ),
  stats: {
    english: { name: 'English Baseline Accuracy', unit: '%', better: 'higher', note: 'Reference factual recall accuracy on English queries from Table 13.' },
    clc: { name: 'Mean Cross-Lingual Consistency', unit: 'score', better: 'higher', note: 'Unweighted mean Baseline pairwise Jaccard overlap across the 18 Indian languages from Table 14.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const accSec = sliceBetween(text, /Lang\s+Strategy\s+Llama 3\.1\s+Llama 3\.2\s+Gemma 3\s+Qwen 2\.5/, /Table\s+13:\s*Consolidated multilingual evaluation accuracy/, 25000);
    const clcSec = sliceBetween(text, /Table\s+13:\s*Consolidated multilingual evaluation accuracy[\s\S]*?Lang\s+Strategy\s+Llama 3\.1/, /Table\s+14:\s*Consolidated Cross-Lingual Consistency/, 25000);
    const acc = parseIndicTable(accSec);
    const clc = parseIndicTable(clcSec);
    if (acc.byLang.size !== 18) throw new Error(`indicklar: expected 18 languages in Table 13, got ${acc.byLang.size}`);
    if (clc.byLang.size !== 18) throw new Error(`indicklar: expected 18 languages in Table 14, got ${clc.byLang.size}`);
    const langs = Object.keys(LANG_KEYS);
    return MODELS.map((model, idx) => {
      const metrics: Record<string, number> = {};
      let accSum = 0;
      let clcSum = 0;
      for (const lang of langs) {
        const v = acc.byLang.get(lang)![idx];
        metrics[LANG_KEYS[lang]] = round(v * 100, 1);
        accSum += v;
        clcSum += clc.byLang.get(lang)![idx];
      }
      if (acc.english) metrics.english = round(acc.english[idx] * 100, 1);
      metrics.clc = round(clcSum / langs.length, 3);
      return {
        model,
        score: round((accSum / langs.length) * 100, 2),
        metrics,
      };
    });
  },
};

export default board;
