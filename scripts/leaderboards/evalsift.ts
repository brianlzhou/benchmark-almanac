import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.681.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2504.09081';

function canonicalEvalSiftModel(raw: string): string {
  const s = raw.replace(/\s*\(ours\)\s*$/i, '').trim();
  if (/^(?:SALMONN-7B|SAL)$/i.test(s)) return 'SALMONN-7B';
  if (/^(?:Qwen2-Audio-Inst\.?|Qwen2-Audio-Instruct|QwA)$/i.test(s)) return 'Qwen2-Audio-7B-Instruct';
  if (/^O-ASQA-LLM$/i.test(s)) return 'O-ASQA-LLM';
  if (/^(?:SIFT-LLM|SIFL)$/i.test(s)) return 'SIFT-LLM';
  return guardSnapshot(s);
}

export default {
  benchmark: 'evalsift',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from EvalSIFT (ACL 2025, 2025.acl-long.681, Tables 3, 5, and 16), licensed under CC BY 4.0.',
  parts: {
    acoustic_level: { name: 'Acoustic-Level (EN)', group: 'English Category', unit: '%', better: 'higher' },
    content_level: { name: 'Content-Level (EN)', group: 'English Category', unit: '%', better: 'higher' },
    word_align: { name: 'Word-Align (EN)', group: 'English Category', unit: '%', better: 'higher' },
    comparison: { name: 'Comparison (EN)', group: 'English Category', unit: '%', better: 'higher' },
    german: { name: 'German Closed-Ended', group: 'Language', unit: '%', better: 'higher' },
    french: { name: 'French Closed-Ended', group: 'Language', unit: '%', better: 'higher' },
    italian: { name: 'Italian Closed-Ended', group: 'Language', unit: '%', better: 'higher' },
    spanish: { name: 'Spanish Closed-Ended', group: 'Language', unit: '%', better: 'higher' },
  },
  stats: {
    open_ended_en: { name: 'EvalSIFT Open-Ended Score (EN)', unit: 'score', better: 'higher' },
    open_ended_de: { name: 'EvalSIFT Open-Ended Score (DE)', unit: 'score', better: 'higher' },
    open_ended_fr: { name: 'EvalSIFT Open-Ended Score (FR)', unit: 'score', better: 'higher' },
    open_ended_it: { name: 'EvalSIFT Open-Ended Score (IT)', unit: 'score', better: 'higher' },
    open_ended_es: { name: 'EvalSIFT Open-Ended Score (ES)', unit: 'score', better: 'higher' },
  },
  headline:
    'Closed-ended EvalSIFT (English) accuracy (%) judged by Claude 3.5 Sonnet from Table 3 of the SIFT-50M paper (ACL 2025), paired with English subcategory accuracies from Table 16 and non-English closed-ended and open-ended (0 to 10 scale) scores from Table 5. Higher is better.',
  aliases: {
    'SALMONN-7B': 'salmonn',
    'Qwen2-Audio-7B-Instruct': 'qwen2-audio-7b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec3 = sliceBetween(text, /Closed-Ended\s+Open-Ended\s+Dynamic-Superb Tasks/i, /Table 3:/i, 3000);
    const sec5 = sliceBetween(text, /Model\s+German\s+French\s+Italian\s+Spanish/i, /Table 5:/i, 2000);
    const sec16 = sliceBetween(text, /Model\s+Acoustic-Level\s+Content-Level\s+Word-Align\s+Comparison/i, /Table 16:/i, 2000);

    const subMap = new Map<string, number[]>();
    for (const r of parsePdfRows(sec16, { minNums: 4, maxNums: 4 })) {
      subMap.set(canonicalEvalSiftModel(r.label), r.nums);
    }

    const langMap = new Map<string, number[]>();
    const re5 =
      /\b(SAL|QwA|SIFL)\s+(\d+\.\d+)\s*\|\s*(\d+\.\d+)\s+(\d+\.\d+)\s*\|\s*(\d+\.\d+)\s+(\d+\.\d+)\s*\|\s*(\d+\.\d+)\s+(\d+\.\d+)\s*\|\s*(\d+\.\d+)/;
    for (const line of sec5.split(/\r?\n/)) {
      const m = line.match(re5);
      if (!m) continue;
      langMap.set(canonicalEvalSiftModel(m[1]), m.slice(2).map(Number));
    }

    const rows: LeaderboardRow[] = [];
    for (const r of parsePdfRows(sec3, { minNums: 10, maxNums: 10 })) {
      const model = canonicalEvalSiftModel(r.label);
      const evalClosed = r.nums[1];
      const evalOpen = r.nums[3];
      const metrics: Record<string, number> = { open_ended_en: evalOpen };
      const sub = subMap.get(model);
      if (sub) {
        metrics.acoustic_level = sub[0];
        metrics.content_level = sub[1];
        metrics.word_align = sub[2];
        metrics.comparison = sub[3];
      }
      const lang = langMap.get(model);
      if (lang) {
        metrics.german = lang[0];
        metrics.open_ended_de = lang[1];
        metrics.french = lang[2];
        metrics.open_ended_fr = lang[3];
        metrics.italian = lang[4];
        metrics.open_ended_it = lang[5];
        metrics.spanish = lang[6];
        metrics.open_ended_es = lang[7];
      }
      rows.push({ model, score: evalClosed, metrics });
    }
    if (rows.length !== 4) throw new Error(`evalsift: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
