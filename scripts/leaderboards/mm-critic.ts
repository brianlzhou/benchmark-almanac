import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, round, sliceBetween, parsePdfRows } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.733.pdf';

// Table 9 (p. 14) gives exact OpenRouter API endpoints for all 18 models in Table 2.
const MODEL_MAP: Record<string, string> = {
  'o4-mini': 'o4-mini',
  'GPT-4o': 'GPT-4o-2024-11-20',
  'GPT-4o-mini': guardSnapshot('GPT-4o-mini'),
  'Claude-3.7-sonnet': 'Claude 3.7 Sonnet',
  'Gemini-2.5-flash': guardSnapshot('Gemini 2.5 Flash'),
  'Gemini-2.5-pro': guardSnapshot('Gemini 2.5 Pro'),
  'Grok-2-vision': 'Grok-2-Vision-1212',
  'Qwen2.5-vl-32b-instruct': 'Qwen2.5-VL-32B-Instruct',
  'Qwen2.5-vl-72b-instruct': 'Qwen2.5-VL-72B-Instruct',
  'Pixtral-large': 'Pixtral Large',
  'Llama-4-maverick': 'Llama-4-Maverick',
  'Gemma-3-4b': 'Gemma-3-4B-IT',
  'Qwen2.5-vl-7b': 'Qwen2.5-VL-7B-Instruct',
  'Llama-3.2-11b-vision': 'Llama-3.2-11B-Vision-Instruct',
  'Pixtral-12b': 'Pixtral-12B',
  'Gemma-3-12b': 'Gemma-3-12B-IT',
  'Gemma-3-27b': 'Gemma-3-27B-IT',
  'Llama-4-scout': 'Llama-4-Scout',
};

const board: Leaderboard = {
  benchmark: 'mm-critic',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.733/',
  feed: FEED,
  terms: 'Table 2 from the MM-CRITIC Findings of EMNLP 2025 paper (2025.findings-emnlp.733, ACL Anthology, CC BY 4.0).',
  headline: 'Overall Avg. ACCcritic (%) scaled from 0 to 1 from Table 2, with Core, Core Single-image, Open, and Open Single-image accuracies in parts and overall Critique Score (0 to 10) in stats.',
  parts: {
    core: { name: 'Core', group: 'Subset' },
    coreSingle: { name: 'Core Single-image', group: 'Subset' },
    open: { name: 'Open', group: 'Subset' },
    openSingle: { name: 'Open Single-image', group: 'Subset' },
  },
  stats: {
    critiqueScore: { name: 'Average Critique Score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Proprietary Models\s*\n\s*o4-mini/, /Table 2:\s*Main results about ACCcritic/i, 6000);
    const parsed = parsePdfRows(sec, { minNums: 10, maxNums: 10 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const [cAcc, _cSc, csAcc, _csSc, oAcc, _oSc, osAcc, _osSc, avgAcc, avgSc] = r.nums;
      const model = MODEL_MAP[r.label] ?? guardSnapshot(r.label);
      rows.push({
        model,
        score: round(avgAcc * 100, 1),
        metrics: {
          core: round(cAcc * 100, 1),
          coreSingle: round(csAcc * 100, 1),
          open: round(oAcc * 100, 1),
          openSingle: round(osAcc * 100, 1),
          critiqueScore: round(avgSc, 3),
        },
      });
    }
    if (rows.length !== 18) throw new Error(`mm-critic: expected 18 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
