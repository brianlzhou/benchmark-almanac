import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2025.acl-long.925.pdf';

// Exact checkpoints and API snapshots from Appendix B.2 (Section 4.2 notes all models except Aya-expanse are instruction-tuned).
const MODEL_MAP: Record<string, string> = {
  'Llama-3.2-3B': 'Llama-3.2-3B-Instruct',
  'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
  'Gemma-2-2B': 'gemma-2-2b-it',
  'Gemma-2-9B': 'gemma-2-9b',
  'Aya-expanse-8b': 'Aya-Expanse-8B',
  'Aya-101-13B': 'aya-101',
  'Ministral-8B': 'Ministral-8B-Instruct-2410',
  'Claude-3.5-sonnet': 'claude-3-5-sonnet-20240620',
  'Claude-3-opus': 'claude-3-opus-20240229',
  'Gemini1.5-flash': 'gemini-1.5-flash-002',
  'GPT-4': 'gpt-4-turbo-2024-04-09',
};

const board: Leaderboard = {
  benchmark: 'culemo',
  static: 'paper',
  url: 'https://arxiv.org/abs/2503.10688',
  feed: FEED,
  terms: 'Tables 2 and 5 from the CuLEmo ACL 2025 paper (2025.acl-long.925, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean cross-cultural emotion prediction accuracy (%) across all 11 country-language prompt columns in Table 2 (converted from 0 to 1 proportions), with per-culture English and in-language accuracies in parts and Table 5 culture-aware sentiment analysis average accuracy in stats.',
  aliases: {
    'Ministral-8B-Instruct-2410': 'ministral-8b',
  },
  parts: {
    usaEn: { name: 'USA (English)', group: 'English Prompt', unit: '%' },
    uaeEn: { name: 'UAE (English)', group: 'English Prompt', unit: '%' },
    uaeAr: { name: 'UAE (Arabic)', group: 'In-Language Prompt', unit: '%' },
    deuEn: { name: 'Germany (English)', group: 'English Prompt', unit: '%' },
    deuDe: { name: 'Germany (German)', group: 'In-Language Prompt', unit: '%' },
    ethEn: { name: 'Ethiopia (English)', group: 'English Prompt', unit: '%' },
    ethAm: { name: 'Ethiopia (Amharic)', group: 'In-Language Prompt', unit: '%' },
    indEn: { name: 'India (English)', group: 'English Prompt', unit: '%' },
    indiaHindi: { name: 'India (Hindi)', group: 'In-Language Prompt', unit: '%' },
    mexEn: { name: 'Mexico (English)', group: 'English Prompt', unit: '%' },
    mexEs: { name: 'Mexico (Spanish)', group: 'In-Language Prompt', unit: '%' },
  },
  stats: {
    enAvg: { name: 'English Prompt Mean Accuracy', unit: '%', better: 'higher' },
    inLangAvg: { name: 'In-Language Prompt Mean Accuracy', unit: '%', better: 'higher' },
    sentimentAvg: { name: 'Culture-Aware Sentiment Analysis Mean Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t2 = sliceBetween(
      text,
      /USA\s+UAE\s+Germany\s+Ethiopia\s+India\s+Mexico/,
      /Table 2:\s*LLMs/i,
      4000,
    );
    const t5 = sliceBetween(
      text,
      /Figure 5:\s*Sentiment/i,
      /Table 5:\s*Accuracy for culture-aware sentiment/i,
      4000,
    );

    const rowRe = /^\s*([A-Za-z][A-Za-z0-9.\-*]+)\s+((?:0\.\d{2}\s+){10}0\.\d{2})\s*$/;

    const sentAvg = new Map<string, number>();
    for (const line of t5.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const key = m[1].replace(/\*+$/, '').trim();
      const vals = m[2].trim().split(/\s+/).map((x) => Number(x) * 100);
      sentAvg.set(key, round(vals.reduce((a, b) => a + b, 0) / vals.length, 2));
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t2.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const key = m[1].replace(/\*+$/, '').trim();
      const vals = m[2].trim().split(/\s+/).map((x) => round(Number(x) * 100, 1));
      if (vals.length !== 11) continue;
      const [usaEn, uaeEn, uaeAr, deuEn, deuDe, ethEn, ethAm, indEn, indiaHindi, mexEn, mexEs] = vals;
      const meanAll = round(vals.reduce((a, b) => a + b, 0) / 11, 2);
      const meanEn = round((usaEn + uaeEn + deuEn + ethEn + indEn + mexEn) / 6, 2);
      const meanInLang = round((uaeAr + deuDe + ethAm + indiaHindi + mexEs) / 5, 2);
      const metrics: Record<string, number> = {
        usaEn,
        uaeEn,
        uaeAr,
        deuEn,
        deuDe,
        ethEn,
        ethAm,
        indEn,
        indiaHindi,
        mexEn,
        mexEs,
        enAvg: meanEn,
        inLangAvg: meanInLang,
      };
      const sAvg = sentAvg.get(key);
      if (sAvg !== undefined) metrics.sentimentAvg = sAvg;
      const mapped = MODEL_MAP[key] ?? key;
      rows.push({
        model: guardSnapshot(mapped),
        score: meanAll,
        metrics,
      });
    }
    if (rows.length !== 11) throw new Error(`culemo: expected 11 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
