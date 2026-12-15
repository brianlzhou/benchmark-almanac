import { cleanCell, isRefRow, pdfText, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.emnlp-main.531.pdf';
const PAPER_URL = 'https://aclanthology.org/2023.emnlp-main.531/';

export default {
  benchmark: 'this-is-not-a-dataset',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from This is not a Dataset (ACL Anthology 2023.emnlp-main.531, Tables 8 and 9), licensed under CC BY 4.0.',
  parts: {
    noDistAff: { name: 'W/o Distractor Affirmation', group: 'Accuracy', unit: '%', better: 'higher' },
    noDistNeg: { name: 'W/o Distractor Negation', group: 'Accuracy', unit: '%', better: 'higher' },
    distAff: { name: 'W/ Distractor Affirmation', group: 'Accuracy', unit: '%', better: 'higher' },
    distNeg: { name: 'W/ Distractor Negation', group: 'Accuracy', unit: '%', better: 'higher' },
  },
  stats: {
    coherenceAll: { name: 'Coherence All', unit: '%', better: 'higher' },
    coherenceNoDist: { name: 'Coherence W/o Distractor', unit: '%', better: 'higher' },
    coherenceDist: { name: 'Coherence W/ Distractor', unit: '%', better: 'higher' },
  },
  headline:
    'Overall zero-shot sentence-level accuracy (%) from Appendix Table 8 (26 open LLMs evaluated with 8-bit quantization) and Table 9 (Float16 Vicuna-13B v1.1) of the EMNLP 2023 paper. Higher is better. Random is excluded, and 8-bit quantized runs are labeled separately so only unquantized Float16 weights credit catalog models.',
  aliases: {
    'Vicuna-13B-v1.1': 'vicuna-13b-v1-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const appA = text.slice(text.search(/Extended zero-shot results/i));
    const t8 = sliceBetween(appA, /Model\s+name\s+Model\s+Type/i, /Table 8:\s*Zero-shot performance/i, 6000);
    const t9 = sliceBetween(appA, /Model\s+name\s+Precision/i, /Table 9:\s*Zero-shot performance/i, 2000);

    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();

    const row8Re =
      /^\s*([A-Za-z0-9._-]+)\s+(?:Foundation|Dialogue|DIalogue|Instruction)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/;
    for (const line of t8.split(/\r?\n/)) {
      const m = line.match(row8Re);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const model = `${raw}+8bit`;
      if (seen.has(model)) continue;
      seen.add(model);
      rows.push({
        model,
        score: Number(m[5]),
        metrics: {
          coherenceAll: Number(m[2]),
          coherenceNoDist: Number(m[3]),
          coherenceDist: Number(m[4]),
          noDistAff: Number(m[6]),
          noDistNeg: Number(m[7]),
          distAff: Number(m[8]),
          distNeg: Number(m[9]),
        },
      });
    }

    const row9Re =
      /^\s*Vicuna13B\s+Float16\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/i;
    let foundFp16 = false;
    for (const line of t9.split(/\r?\n/)) {
      const m = line.match(row9Re);
      if (!m) continue;
      foundFp16 = true;
      rows.push({
        model: 'Vicuna-13B-v1.1',
        score: Number(m[4]),
        metrics: {
          coherenceAll: Number(m[1]),
          coherenceNoDist: Number(m[2]),
          coherenceDist: Number(m[3]),
          noDistAff: Number(m[5]),
          noDistNeg: Number(m[6]),
          distAff: Number(m[7]),
          distNeg: Number(m[8]),
        },
      });
    }

    if (rows.length < 25 || !foundFp16) {
      throw new Error(`this-is-not-a-dataset: expected >=25 rows and Float16 Vicuna13B, got ${rows.length} (fp16=${foundFp16})`);
    }
    return rows;
  },
} satisfies Leaderboard;
