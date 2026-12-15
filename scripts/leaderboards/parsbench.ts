import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Full model names from Section 3.1 of the paper
const MODEL_MAP: Record<string, string> = {
  'Aya-8B': 'Aya Expanse 8B',
  'Aya-32B': 'Aya Expanse 32B',
  'Llama3.3-70B': 'Llama 3.3 70B Instruct',
  'Gemma3-12B': 'Gemma 3 12B',
  'Gemma3-27B': 'Gemma 3 27B',
  'Mistral-7B': 'Mistral-7B-Instruct-v0.3',
  'Mistral-24B': 'Mistral-Small-24B (version unspecified)',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
  'Qwen2.5-14B': 'Qwen2.5-14B',
  'Qwen2.5-72B': 'Qwen2.5-72B-Instruct',
  'GPT-5 mini': 'GPT-5 mini',
};

const board: Leaderboard = {
  benchmark: 'parsbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2635/',
  feed: 'https://aclanthology.org/2026.emnlp-main.2635.pdf',
  terms: 'Tables 2 and 3 from the ParsBench paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Mean Expert-QA accuracy across English and Persian prompts over 1,665 Persian cultural commonsense questions, scaled to percentage.',
  parts: {
    en: { name: 'English Prompt', group: 'Prompt language' },
    fa: { name: 'Persian Prompt', group: 'Prompt language' },
    mcq: { name: 'Multiple-Choice', group: 'Format' },
    completion: { name: 'Sentence Completion', group: 'Format' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec2 = sliceBetween(text, /LLM\s+Overall\s+MCQ\s+Completion/, /Table\s+2:\s*Accuracy of different LLMs/, 3000);
    const sec3 = sliceBetween(text, /Table\s+2:\s*Accuracy of different LLMs/, /Table\s+3:\s*Accuracy of different LLMs/, 4000);

    const rows: LeaderboardRow[] = [];

    // Table 2 sits on the right column of page 2 (cols 55+)
    for (const line of sec2.split(/\r?\n/)) {
      const right = line.slice(55).trim();
      const m = right.match(/^([A-Za-z][A-Za-z0-9. -]+?)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const [en, fa, mcqEn, mcqFa, compEn, compFa] = m.slice(2).map(Number);
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        setting: 'zero-shot',
        score: round(((en + fa) / 2) * 100, 1),
        metrics: {
          en: round(en * 100, 1),
          fa: round(fa * 100, 1),
          mcq: round(((mcqEn + mcqFa) / 2) * 100, 1),
          completion: round(((compEn + compFa) / 2) * 100, 1),
        },
      });
    }

    // Table 3 sits on the left column of page 3 (cols 0-61)
    for (const line of sec3.split(/\r?\n/)) {
      const left = line.slice(0, 62).trim();
      const m = left.match(/^([A-Za-z][A-Za-z0-9. -]+?)-?\s*CoT\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)$/);
      if (!m) continue;
      const raw = cleanCell(m[1]).replace(/-$/, '').trim();
      const [en, fa, mcqEn, mcqFa, compEn, compFa] = m.slice(2).map(Number);
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        setting: 'cot',
        score: round(((en + fa) / 2) * 100, 1),
        metrics: {
          en: round(en * 100, 1),
          fa: round(fa * 100, 1),
          mcq: round(((mcqEn + mcqFa) / 2) * 100, 1),
          completion: round(((compEn + compFa) / 2) * 100, 1),
        },
      });
    }

    if (rows.length < 22) throw new Error(`ParsBench Tables 2-3 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
