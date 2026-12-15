// CapMem evaluates episodic memory over 75 long egocentric videos (33.7 hours) and 1,000 multiple-choice questions.
// Table 3 reports overall QA accuracy (%) across CleanQA (text-only blind test), 30s CaptionQA (Cap30), 60s CaptionQA
// (Cap60), and Direct VideoQA across 12 models. Table 10 gives exact open-weight Hugging Face checkpoints.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  pdfText,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-industry.233.pdf';

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^Qwen3-VL-(2B|4B|8B|32B)$/i.test(s)) return `${s}-Instruct`;
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'capmem',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-industry.233/',
  feed: FEED,
  terms: 'Tables 3 and 10 from the CapMem EMNLP 2026 Industry paper (ACL Anthology, CC BY 4.0).',
  headline: 'Table 3 evaluates four formats where Direct VideoQA is partial for Gemini 3 Flash, so the headline uses 30-second full-coverage CaptionQA (Cap30) evaluated on all 1,000 questions for every model.',
  stats: {
    cap60: {
      name: '60-second CaptionQA',
      unit: '%',
      better: 'higher',
      note: 'Full-coverage CaptionQA accuracy using 60-second caption windows across all 1,000 questions.',
    },
    directVideoQa: {
      name: 'Direct VideoQA',
      unit: '%',
      better: 'higher',
      note: 'Single-turn native video input accuracy on the full 1,000 questions (omitted where only a partial subset was run).',
    },
    cleanQa: {
      name: 'CleanQA (text-only blind baseline)',
      unit: '%',
      note: 'Text-only control without video input used as a visual-bypass sanity check.',
    },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Model\s+Clean\s+Cap30\s+Cap60\s+Video/,
      /Table 3:\s*Overall model accuracy across evaluation formats\./,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const right = rawLine.slice(56).trim();
      const m = right.match(/^([A-Za-z][A-Za-z0-9 .-]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)([∗*]?)$/);
      if (!m) continue;
      const model = mapModel(m[1]);
      const cleanQa = Number(m[2]);
      const cap30 = Number(m[3]);
      const cap60 = Number(m[4]);
      const isPartialVideo = m[6].length > 0;
      const directVideoQa = Number(m[5]);
      rows.push({
        model,
        setting: 'Cap30',
        score: cap30,
        metrics: {
          cap60,
          cleanQa,
          ...(!isPartialVideo ? { directVideoQa } : {}),
        },
      });
    }
    if (rows.length < 12) throw new Error(`capmem: expected 12 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
