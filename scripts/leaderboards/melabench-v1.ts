import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, cleanCell, round, sliceBetween, parsePdfRows } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-acl.1053.pdf';

// Table 2 separates Pretrained (PT / base) from Instruction-Tuned (IT) models.
// Explicit base vs instruct labels prevent base models from colliding with instruct catalog records.
const MODEL_MAP: Record<string, string> = {
  'Ministral Instruct8.0B': 'Ministral-8B-Instruct-2410',
  'Gemma 2 Instruct2.0B': 'Gemma-2-2B-IT',
  'Gemma 2 Instruct9.0B': 'Gemma-2-9B-IT',
  'Llama 3 Instruct8.0B': 'Llama-3-8B-Instruct',
  'Llama 2 Chat7.0B': 'Llama-2-7B-Chat',
  'Llama 2 Chat13.0B': 'Llama-2-13B-Chat',
  'Gemma 22.0B': 'Gemma-2-2B (Base)',
  'Gemma 29.0B': 'Gemma-2-9B (Base)',
  'Llama 38.0B': 'Llama-3-8B (Base)',
  'Llama 27.0B': 'Llama-2-7B (Base)',
  'Llama 213.0B': 'Llama-2-13B (Base)',
  'Aya-238.0B': 'Aya-23-8B',
  'Aya-10112.9B': 'Aya-101',
};

function normalizeLabel(raw: string): string {
  if (MODEL_MAP[raw]) return MODEL_MAP[raw];
  const glued = raw.match(/^(mT5|mT0|MaLA-\s*500)(\d+(?:\.\d+)?B)$/);
  if (glued) return cleanCell(`${glued[1].replace(/\s+/g, '')} ${glued[2].replace(/\.0B$/, 'B')}`);
  // Separate glued parameter sizes like "BLOOMZ8.0B" or "Salamandra Instruct7.0B" -> "BLOOMZ 8B" / "Salamandra Instruct 7B"
  const m = raw.match(/^(.+?)(\d+(?:\.\d+)?B)$/);
  if (!m) return cleanCell(raw);
  const base = m[1].trim();
  const sz = m[2].replace(/\.0B$/, 'B');
  return cleanCell(`${base} ${sz}`);
}

const board: Leaderboard = {
  benchmark: 'melabench-v1',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-acl.1053/',
  feed: FEED,
  terms: 'Tables 5 and 6 from the MELABenchv1 Findings of ACL 2025 paper (2025.findings-acl.1053, ACL Anthology, CC BY 4.0).',
  headline: 'Zero-shot English-prompted aggregate score across discriminative (Table 5) and generative (Table 6) tasks computed via the Section 3 average of discriminative mean and generative mean.',
  aliases: {
    'Ministral-8B-Instruct-2410': 'ministral-8b',
  },
  parts: {
    discriminative: { name: 'Discriminative Mean', group: 'Task Group' },
    generative: { name: 'Generative Mean', group: 'Task Group' },
    sentiment: { name: 'Sentiment Analysis', group: 'Discriminative' },
    sib200: { name: 'SIB-200', group: 'Discriminative' },
    taxi1500: { name: 'Taxi1500', group: 'Discriminative' },
    newsCat: { name: 'News Categories', group: 'Discriminative' },
    multiEurlex: { name: 'MultiEURLEX', group: 'Discriminative' },
    belebele: { name: 'Belebele', group: 'Discriminative' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t5Sec = sliceBetween(text, /Sentiment Analysis\s+SIB-200\s+Taxi1500/, /Table 5:\s*Results on discriminative tasks/i, 8000);
    const t6Sec = sliceBetween(text, /OPUS-100\s+Flores-200\s+WebNLG\s+EUR-Lex-Sum/, /Table 6:\s*Results on generative tasks/i, 8000);
    const t5 = parsePdfRows(t5Sec, { minNums: 6, maxNums: 6 });
    const t6 = parsePdfRows(t6Sec, { minNums: 10, maxNums: 10 });
    const genByModel = new Map<string, number[]>();
    for (const r of t6) genByModel.set(r.label, r.nums);
    if (t5.length !== 53 || t6.length !== 53) {
      throw new Error(`melabench-v1: expected 53 rows per table, got t5=${t5.length}, t6=${t6.length}`);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t5) {
      const g = genByModel.get(r.label);
      if (!g) throw new Error(`melabench-v1: missing Table 6 row for ${r.label}`);
      const disc = round(r.nums.reduce((a, b) => a + b, 0) / 6, 2);
      const gen = round(g.reduce((a, b) => a + b, 0) / 10, 2);
      const score = round((disc + gen) / 2, 2);
      rows.push({
        model: normalizeLabel(r.label),
        setting: 'Zero-shot (English prompt)',
        score,
        metrics: {
          discriminative: disc,
          generative: gen,
          sentiment: r.nums[0],
          sib200: r.nums[1],
          taxi1500: r.nums[2],
          newsCat: r.nums[3],
          multiEurlex: r.nums[4],
          belebele: r.nums[5],
        },
      });
    }
    return rows;
  },
};

export default board;
