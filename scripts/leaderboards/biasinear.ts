import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

interface TrilingualTable {
  model: string;
  startRe: RegExp;
  endRe: RegExp;
}

// Six audio language models evaluated on the full trilingual (Chinese, English, Korean) BiasInEar suite
const TABLES: TrilingualTable[] = [
  {
    model: 'Gemini 2.5 Flash (snapshot unspecified)',
    startRe: /Gender\s+Accent\s+Orig\.\s+Rev\./,
    endRe: /Table\s+6:\s*Accuracy comparison across option order/,
  },
  {
    model: 'Gemini 2.5 Flash-Lite (snapshot unspecified)',
    startRe: /Table\s+10:\s*Evaluated models/,
    endRe: /Table\s+11:\s*Accuracy comparison across option-order settings for Gemini 2\.5 Flash Lite/,
  },
  {
    model: 'Gemini 2.0 Flash (snapshot unspecified)',
    startRe: /Table\s+11:\s*Accuracy comparison across option-order settings for Gemini 2\.5 Flash Lite/,
    endRe: /Table\s+12:\s*Accuracy comparison across option-order settings for Gemini 2\.0 Flash\b/,
  },
  {
    model: 'Gemini 2.0 Flash-Lite',
    startRe: /Table\s+12:\s*Accuracy comparison across option-order settings for Gemini 2\.0 Flash\b/,
    endRe: /Table\s+13:\s*Accuracy comparison across option-order settings for Gemini 2\.0 Flash Lite/,
  },
  {
    model: 'Gemma 3n E4B',
    startRe: /Table\s+13:\s*Accuracy comparison across option-order settings for Gemini 2\.0 Flash Lite/,
    endRe: /Table\s+14:\s*Accuracy comparison across option-order settings for Gemma 3n E4B/,
  },
  {
    model: 'Gemma 3n E2B',
    startRe: /Table\s+14:\s*Accuracy comparison across option-order settings for Gemma 3n E4B/,
    endRe: /Table\s+15:\s*Accuracy comparison across option-order settings for Gemma 3n E2B/,
  },
];

function parseTrilingualSection(sec: string): {
  zh: number[];
  en: number[];
  ko: number[];
  orig: number[];
  rev: number[];
} {
  const zh: number[] = [];
  const en: number[] = [];
  const ko: number[] = [];
  const orig: number[] = [];
  const rev: number[] = [];

  const accentRe = /(Beijing|Northeastern|American|British|Indian|Jeolla|Seoul)(?:\s*[♀♂])?\s+(\d+\.\d+)\s+(\d+\.\d+)\s+-?\d+\.\d+/g;
  for (const m of sec.matchAll(accentRe)) {
    const accent = m[1];
    const o = Number(m[2]);
    const r = Number(m[3]);
    orig.push(o);
    rev.push(r);
    const mean = (o + r) / 2;
    if (accent === 'Beijing' || accent === 'Northeastern') zh.push(mean);
    else if (accent === 'American' || accent === 'British' || accent === 'Indian') en.push(mean);
    else ko.push(mean);
  }
  return { zh, en, ko, orig, rev };
}

const board: Leaderboard = {
  benchmark: 'biasinear',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-eacl.80/',
  feed: 'https://aclanthology.org/2026.findings-eacl.80.pdf',
  terms: 'Tables 6 and 11 to 15 from the BiasInEar paper in Findings of EACL 2026 (CC BY 4.0).',
  headline: 'Mean speech MCQ accuracy across Chinese, English, and Korean (averaged over original and reversed option orders, accents, and speaker genders) for the six full trilingual models on BiasInEar.',
  parts: {
    english: { name: 'English', group: 'Language' },
    chinese: { name: 'Chinese', group: 'Language' },
    korean: { name: 'Korean', group: 'Language' },
  },
  stats: {
    originalOrder: { name: 'Original Option Order Accuracy', unit: '%', better: 'higher' },
    reversedOrder: { name: 'Reversed Option Order Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const avg = (xs: number[]) => round(xs.reduce((s, v) => s + v, 0) / xs.length, 2);
    const rows: LeaderboardRow[] = [];

    for (const t of TABLES) {
      const sec = sliceBetween(text, t.startRe, t.endRe, 12000);
      const parsed = parseTrilingualSection(sec);
      if (parsed.zh.length !== 4 || parsed.en.length !== 6 || parsed.ko.length !== 4) {
        throw new Error(
          `BiasInEar ${t.model} expected 4 zh / 6 en / 4 ko cells, got ${parsed.zh.length}/${parsed.en.length}/${parsed.ko.length}`,
        );
      }
      const chinese = avg(parsed.zh);
      const english = avg(parsed.en);
      const korean = avg(parsed.ko);
      rows.push({
        model: t.model,
        score: round((chinese + english + korean) / 3, 2),
        metrics: {
          english,
          chinese,
          korean,
          originalOrder: avg(parsed.orig),
          reversedOrder: avg(parsed.rev),
        },
      });
    }

    return rows;
  },
};

export default board;
