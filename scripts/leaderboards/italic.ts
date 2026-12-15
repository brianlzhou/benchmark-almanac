import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.naacl-long.68.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.naacl-long.68/';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^claude[\s-]+3\.5[\s-]+sonnet$/i.test(s)) return guardSnapshot('Claude 3.5 Sonnet');
  if (/^gemini-pro-1\.5$/i.test(s)) return guardSnapshot('Gemini 1.5 Pro');
  if (/^gemini-flash-1\.5$/i.test(s)) return guardSnapshot('Gemini 1.5 Flash');
  if (/^gpt-4o-2024-08-06$/i.test(s)) return 'gpt-4o-2024-08-06';
  return guardSnapshot(s);
}

export default {
  benchmark: 'italic',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from ITALIC (ACL Anthology 2025.naacl-long.68, Table 2), licensed under CC BY 4.0.',
  headline:
    'Zero-shot overall accuracy (%) across all 10,000 ITALIC questions from Table 2, with all 12 zero-shot category accuracies in parts and five-shot overall accuracy reported as a stat. Section 3.2 confirms all evaluated models are instruction-tuned, Table 2 specifies gpt-4o-2024-08-06, and undated Claude 3.5 Sonnet, GPT-4o mini, Gemini 1.5 Pro/Flash, and Mistral Large snapshots are guarded.',
  aliases: {
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'claude-3-haiku': 'claude-3-haiku',
    'llama-3.1-405b': 'llama-3-1-405b',
    'llama-3.1-70b': 'llama-3-1-70b-instruct',
    'llama-3.1-8b': 'llama-3-1-8b',
    'mistral-nemo': 'mistral-nemo',
  },
  parts: {
    art: { name: 'Art History', group: 'Culture and Commonsense' },
    civic: { name: 'Civic Education', group: 'Culture and Commonsense' },
    events: { name: 'Current Events', group: 'Culture and Commonsense' },
    geography: { name: 'Geography', group: 'Culture and Commonsense' },
    history: { name: 'History', group: 'Culture and Commonsense' },
    literature: { name: 'Literature', group: 'Culture and Commonsense' },
    tourism: { name: 'Tourism', group: 'Culture and Commonsense' },
    lexicon: { name: 'Lexicon', group: 'Language Capability' },
    morphology: { name: 'Morphology', group: 'Language Capability' },
    orthography: { name: 'Orthography', group: 'Language Capability' },
    synonyms: { name: 'Synonyms and Antonyms', group: 'Language Capability' },
    syntax: { name: 'Syntax', group: 'Language Capability' },
  },
  stats: {
    fiveShotTotal: {
      name: 'Five-Shot Overall Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Overall accuracy across all 10,000 questions in the five-shot evaluation setting (Table 2, bottom).',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec0 = sliceBetween(
      text,
      /Zero-shot\s+Accuracy\s+Art\s*\(980\)/i,
      /Five-shot\s+Accuracy\s+Art\s*\(980\)/i,
      6000,
    );
    const sec5 = sliceBetween(
      text,
      /Five-shot\s+Accuracy\s+Art\s*\(980\)/i,
      /Table 2:\s*Performance \(accuracy %\)/i,
      6000,
    );

    const zeroRows = parsePdfRows(sec0, {
      minNums: 13,
      maxNums: 13,
      skipRe: /^(?:Zero-shot|Models\s+Avg)/i,
    });
    const fiveRows = parsePdfRows(sec5, {
      minNums: 13,
      maxNums: 13,
      skipRe: /^(?:Five-shot|Models\s+Avg)/i,
    });

    if (zeroRows.length !== 17 || fiveRows.length !== 17) {
      throw new Error(`italic: expected 17 zero-shot and 17 five-shot rows, got ${zeroRows.length} and ${fiveRows.length}`);
    }

    const fiveByModel = new Map<string, number>();
    for (const r of fiveRows) {
      fiveByModel.set(normalizeModel(r.label), r.nums[12]);
    }

    return zeroRows.map((r) => {
      const model = normalizeModel(r.label);
      const metrics: Record<string, number> = {
        art: r.nums[0],
        civic: r.nums[1],
        events: r.nums[2],
        geography: r.nums[3],
        history: r.nums[4],
        literature: r.nums[5],
        tourism: r.nums[6],
        lexicon: r.nums[7],
        morphology: r.nums[8],
        orthography: r.nums[9],
        synonyms: r.nums[10],
        syntax: r.nums[11],
      };
      const five = fiveByModel.get(model);
      if (five !== undefined) metrics.fiveShotTotal = five;
      return {
        model,
        score: r.nums[12],
        metrics,
      };
    });
  },
} satisfies Leaderboard;
