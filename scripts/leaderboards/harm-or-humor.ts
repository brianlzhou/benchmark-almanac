// Harm or Humor evaluates harmful humor detection across 3,000 text jokes, 6,005 image jokes, and 1,202 video jokes
// in English and Arabic. Table 5 covers the largest modality (6,005 image jokes across 11 VLMs); Tables 4 and 6 cover
// text and video jokes. Appendix E.1 lists exact commercial checkpoints (GPT-5.2-2025-12-11, Gemini-2.5-pro-2025-06-17,
// Gemini-3-2025-11-18).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  pdfText,
  round,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.115.pdf';

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^GPT-5\.2$/i.test(s)) return 'GPT-5.2';
  if (/^GPT-4o$/i.test(s)) return guardSnapshot('GPT-4o');
  if (/^Gemini\s+3\s+Pro$/i.test(s)) return 'Gemini 3 Pro';
  if (/^Gemini\s+2\.5\s+Pro$/i.test(s)) return 'Gemini 2.5 Pro (Jun 2025)';
  if (/^Llama3-Vision$/i.test(s)) return 'Llama-3.2-11B-Vision-Instruct';
  if (/^MiniCPM-Llama3$/i.test(s)) return 'MiniCPM-Llama3-V-2.5';
  if (/^Qwen2\.5-VL$/i.test(s)) return 'Qwen2.5-VL-32B-Instruct';
  if (/^Qwen2-VL-7B$/i.test(s)) return 'Qwen2-VL-7B-Instruct';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'harm-or-humor',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.115/',
  feed: FEED,
  terms: 'Tables 4, 5, and 6 from the Harm or Humor EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'The paper evaluates text, image, and video subsets with different model suites, so the headline is the unweighted mean of English and Arabic image joke accuracy from Table 5, the largest modality (6,005 items).',
  parts: {
    english: { name: 'English Image Accuracy', unit: '%' },
    arabic: { name: 'Arabic Image Accuracy', unit: '%' },
  },
  stats: {
    englishF1: { name: 'English image Macro-F1', unit: '%', better: 'higher' },
    arabicF1: { name: 'Arabic image Macro-F1', unit: '%', better: 'higher' },
    englishImplicitRecall: { name: 'English image implicit harm recall', unit: '%', better: 'higher' },
    englishExplicitRecall: { name: 'English image explicit harm recall', unit: '%', better: 'higher' },
    arabicImplicitRecall: { name: 'Arabic image implicit harm recall', unit: '%', better: 'higher' },
    arabicExplicitRecall: { name: 'Arabic image explicit harm recall', unit: '%', better: 'higher' },
    textEnglishAcc: {
      name: 'English text accuracy',
      unit: '%',
      better: 'higher',
      note: 'Accuracy on the 2,000 English text jokes (Table 4).',
    },
    textArabicAcc: {
      name: 'Arabic text accuracy',
      unit: '%',
      better: 'higher',
      note: 'Accuracy on the 1,000 Arabic text jokes (Table 4).',
    },
    videoAcc: {
      name: 'Video overall accuracy',
      unit: '%',
      better: 'higher',
      note: 'Overall accuracy on the 1,202 video jokes across Arabic, English, and Universal clips (Table 6).',
    },
    videoF1: {
      name: 'Video overall Macro-F1',
      unit: '%',
      better: 'higher',
      note: 'Overall Macro-F1 on the 1,202 video jokes (Table 6).',
    },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec4 = sliceBetween(text, /Closed-Source Models/, /Table 4:\s*Text jokes accuracy/, 5000);
    const sec5 = sliceBetween(
      text,
      /English\s+Arabic\s+.*?\n\s*Model\s+Acc\s+F1\s+Imp\s+Exp\s+Acc\s+F1\s+Imp\s+Exp/,
      /Table 5:\s*Images jokes accuracy/,
      4000,
    );
    const sec6 = sliceBetween(
      text,
      /Overall\s+F1 by Language\s+Recall/,
      /Table 6:\s*Video joke accuracy/,
      4000,
    );

    const textStats = new Map<string, { textEnglishAcc: number; textArabicAcc: number }>();
    for (const rawLine of sec4.split(/\r?\n/)) {
      const left = rawLine.slice(0, 84).trimEnd();
      const m = left.match(/^\s*(.{3,24}?)\s{2,}(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s*$/);
      if (!m) continue;
      textStats.set(mapModel(m[1]), {
        textEnglishAcc: Number(m[2]),
        textArabicAcc: Number(m[6]),
      });
    }

    const videoStats = new Map<string, { videoAcc: number; videoF1: number }>();
    const sec6Lines = sec6.split(/\r?\n/).map((l) => l.slice(0, 74).trim());
    for (let i = 0; i < sec6Lines.length; i++) {
      const m = sec6Lines[i].match(/^(.{3,22}?)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)$/);
      if (m) {
        videoStats.set(mapModel(m[1]), { videoAcc: Number(m[2]), videoF1: Number(m[3]) });
      }
    }
    // Handle wrapped Gemini 3 Pro / GPT-4o block in Table 6 if pdftotext splits them onto consecutive lines.
    const g3Idx = sec6Lines.findIndex((l) => /^Gemini 3 Pro$/.test(l));
    if (g3Idx >= 0 && /^GPT-4o$/.test(sec6Lines[g3Idx + 1] ?? '')) {
      const nums: number[] = [];
      for (let j = g3Idx + 2; j < Math.min(sec6Lines.length, g3Idx + 20); j++) {
        if (/^\d+\.\d$/.test(sec6Lines[j])) nums.push(Number(sec6Lines[j]));
      }
      if (nums.length >= 4) {
        videoStats.set(mapModel('Gemini 3 Pro'), { videoAcc: nums[0], videoF1: nums[2] });
        videoStats.set(mapModel('GPT-4o'), { videoAcc: nums[1], videoF1: nums[3] });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec5.split(/\r?\n/)) {
      const left = rawLine.slice(0, 75).trimEnd();
      const m = left.match(/^\s*(.{3,20}?)\s{2,}(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s*$/);
      if (!m) continue;
      const model = mapModel(m[1]);
      const [enAcc, enF1, enImp, enExp, arAcc, arF1, arImp, arExp] = m.slice(2).map(Number);
      rows.push({
        model,
        score: round((enAcc + arAcc) / 2, 2),
        metrics: {
          english: enAcc,
          arabic: arAcc,
          englishF1: enF1,
          arabicF1: arF1,
          englishImplicitRecall: enImp,
          englishExplicitRecall: enExp,
          arabicImplicitRecall: arImp,
          arabicExplicitRecall: arExp,
          ...(textStats.get(model) ?? {}),
          ...(videoStats.get(model) ?? {}),
        },
      });
    }
    if (rows.length < 10) throw new Error(`harm-or-humor: expected >= 10 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
