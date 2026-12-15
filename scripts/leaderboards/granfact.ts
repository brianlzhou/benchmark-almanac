// GranFact evaluates reliability-prioritized fine-grained visual description over 581 multi-object
// images with coarse-to-fine hierarchical category labels. Table 1 reports granularity-neutral
// (IR, P, R, F1) and granularity-aware (GIR, Pgran, Rgran, F1gran, Gavg) metrics across three
// prompt styles (Aggressive, Neutral, Conservative).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1814.pdf';

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (s === 'Ours (Qwen3-VL-8B)') return 'Qwen3-VL-8B-Instruct (RP-DPO fine-tuned)';
  if (s === 'Qwen2.5-VL-7B') return 'Qwen2.5-VL-7B-Instruct';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'granfact',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1814/',
  feed: FEED,
  terms: 'Table 1 from the GranFact EMNLP 2026 Findings paper (ACL Anthology, CC BY 4.0).',
  headline: 'Granularity-aware F1 (F1gran) jointly measuring factual reliability and descriptive specificity over hierarchical object categories.',
  stats: {
    gir: { name: 'Granularity-aware image reliability (GIR)', unit: 'score', better: 'higher' },
    pGran: { name: 'Granularity-aware precision', unit: 'score', better: 'higher' },
    rGran: { name: 'Granularity-aware recall', unit: 'score', better: 'higher' },
    gAvg: { name: 'Average granularity', unit: 'score', better: 'higher' },
    ir: { name: 'Image reliability (IR)', unit: 'score', better: 'higher' },
    precision: { name: 'Granularity-neutral precision', unit: 'score', better: 'higher' },
    recall: { name: 'Granularity-neutral recall', unit: 'score', better: 'higher' },
    f1: { name: 'Granularity-neutral F1', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const section = sliceBetween(
      text,
      /Granularity-neutral Metrics\s+Granularity-aware Metrics/,
      /Table 1:\s*Performance on G RAN FACT/,
      4000,
    );

    // Table 1 prints each model name on its Neutral row, flanked by Aggressive (above) and Conservative (below)
    const parsedLines: { label?: string; style: string; nums: number[] }[] = [];
    for (const line of section.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.*?)\s*(Aggressive|Neutral|Conservative)\s+((?:\d+\.\d+\s*){9})$/,
      );
      if (!m) continue;
      const label = cleanCell(m[1]) || undefined;
      const style = m[2];
      const nums = m[3].trim().split(/\s+/).map(Number);
      if (nums.length === 9) parsedLines.push({ label, style, nums });
    }

    if (parsedLines.length % 3 !== 0 || parsedLines.length < 27) {
      throw new Error(`GranFact: expected 27 rows (9 models x 3 prompt styles) in Table 1, got ${parsedLines.length}`);
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < parsedLines.length; i += 3) {
      const group = parsedLines.slice(i, i + 3);
      const rawName = group.find((g) => g.label)?.label;
      if (!rawName) throw new Error(`GranFact: missing model label in 3-row block at index ${i}`);
      const model = mapModel(rawName);
      for (const entry of group) {
        const [ir, precision, recall, f1, gir, pGran, rGran, f1Gran, gAvg] = entry.nums;
        rows.push({
          model,
          setting: entry.style,
          score: round(f1Gran, 4),
          metrics: {
            gir: round(gir, 4),
            pGran: round(pGran, 4),
            rGran: round(rGran, 4),
            gAvg: round(gAvg, 4),
            ir: round(ir, 4),
            precision: round(precision, 4),
            recall: round(recall, 4),
            f1: round(f1, 4),
          },
        });
      }
    }

    return rows;
  },
};

export default board;
