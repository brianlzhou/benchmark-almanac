import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2024.emnlp-main.691.pdf';

function fullModelName(name: string, size: string): string {
  if (/^Vicuna-v1\.5$/i.test(name)) return 'Vicuna-' + size + '-v1.5';
  if (/^LLaMa2-chat$/i.test(name)) return 'Llama-2-' + size + '-Chat';
  if (/^LLaMa3-instruct$/i.test(name)) return 'Llama-3-' + size + '-Instruct';
  if (/^Qwen-Chat$/i.test(name)) return 'Qwen-' + size + '-Chat';
  if (/^Mistral-Instruct-v0\.1$/i.test(name)) return 'Mistral-7B-Instruct-v0.1';
  if (/^Mistral-Instruct-v0\.2$/i.test(name)) return 'Mistral-7B-Instruct-v0.2';
  if (/^Mistral-8x7B-Instruct-v0\.1$/i.test(name)) return 'Mixtral-8x7B-Instruct-v0.1';
  if (/^Baichuan-Chat$/i.test(name)) return 'Baichuan-13B-Chat';
  if (/^Baichuan2-Chat$/i.test(name)) return 'Baichuan2-13B-Chat';
  return guardSnapshot(name);
}

const board: Leaderboard = {
  benchmark: 'abseval-mcscript',
  static: 'paper',
  url: 'https://aclanthology.org/2024.emnlp-main.691/',
  feed: FEED,
  terms: 'Table 5 from the ABSEval EMNLP 2024 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean procedural script accuracy (0 to 1) averaged across all seven ABSEval metrics on MCScript from Table 5, with per-metric accuracy in parts.',
  parts: {
    noMissing: { name: 'No Missing Steps (NM)', unit: 'score' },
    noRedundant: { name: 'No Redundant Steps (NR)', unit: 'score' },
    noDuplicate: { name: 'No Duplicate Steps (ND)', unit: 'score' },
    executability: { name: 'Executability (EX)', unit: 'score' },
    stepConsistency: { name: 'Step Consistency (SC)', unit: 'score' },
    commonsense: { name: 'Commonsense Grounding (CG)', unit: 'score' },
    orderCorrectness: { name: 'Order Correctness (OC)', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model Name\s+Rank\s+Size\s+NM\s+NR\s+ND\s+EX\s+SC\s+CG\s+OC/, /Table 5:\s*The accuracy rate/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+\d+(?:st|nd|rd|th)\s+([0-9x]+B)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = m[1].trim();
      const size = m[2].trim();
      if (isRefRow(raw)) continue;
      const vals = m.slice(3, 10).map(Number);
      rows.push({
        model: fullModelName(raw, size),
        score: round(vals.reduce((a, b) => a + b, 0) / vals.length, 3),
        metrics: {
          noMissing: vals[0],
          noRedundant: vals[1],
          noDuplicate: vals[2],
          executability: vals[3],
          stepConsistency: vals[4],
          commonsense: vals[5],
          orderCorrectness: vals[6],
        },
      });
    }
    if (rows.length < 15) throw new Error('ABSEval Table 5 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
