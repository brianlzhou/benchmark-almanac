// From Script to Shot. Table 2, p. 10.
// The authors align screenplay scenes to movie shots. Equation 4 defines mean scene IoU.
// The first six measures use fractions in the paper. Median rank keeps its original scale.
// Fusion uses five-fold cross-validation. Record both component names to avoid crediting one model.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const pdf = "https://media.eventhosts.cc/Conferences/ECCV2026/pdfs/8805.pdf";
const id = "script-to-shot";

export function parsePaper(text: string): LeaderboardRow[] {
  const pages = text.split('\f');
  function table(page: number, headers: string[]) {
    const lines = (pages[page - 1] ?? '').replace(/−/g, '-').split(/\r?\n/).map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
    const flat = lines.join(' ');
    for (const header of headers) {
      if (!flat.includes(header)) throw new Error(`${id}: missing ${header} on page ${page}`);
    }
    return lines;
  }
  const p10 = table(10, ["Table 2: Aggregate results across all movies.", "Paradigm Method mSIoU BndF1 IoUd IoUnd R@1 R@5 MedR"]);
  const rows: LeaderboardRow[] = [];
  for (const line of p10) {
    const match = line.match(/^(Dialogue|Visual|Temporal|VTR|Fusion\(α=[\d.]+\)) (.+?) ((?:\d+\.\d+ ){6}\d+\.\d+)$/);
    if (!match) continue;
    const [, setting, name, data] = match;
    const model = name.replace(/ \[\d+\]$/, '');
    const values = data.split(' ').map(Number);
    if (values.slice(0, 6).some(v => v < 0 || v > 1)) throw new Error('Invalid scene score');
    const [score, boundaryF1, dialogue, nonDialogue, recall1, recall5, medR] =
      values.map((v, j) => j < 6 ? Number((v * 100).toFixed(5)) : v);
    const models = model.includes('&') ? model.split('&') : undefined;
    rows.push({ model, setting, models, score, metrics: { boundaryF1, dialogue, nonDialogue, recall1, recall5, medR } });
  }
  if (rows.length !== 17) throw new Error(`${id}: expected 17 model rows`);
  return checked(rows, 17);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=10',
  feed: pdf,
  terms: "Public results from the authors' paper, Table 2, p. 10. See the source for terms and attribution. https://eccv.ecva.net/virtual/2026/poster/5093",
  headline: "The score averages scene intersection over union over matched scenes in each movie, then across movies, and expresses the result as a percentage.",
  parts: {
    dialogue: { name: "Dialogue scenes", unit: "%", better: "higher", group: "Mean scene IoU" },
    nonDialogue: { name: "Non-dialogue scenes", unit: "%", better: "higher", group: "Mean scene IoU" },
  },
  stats: {
    boundaryF1: { name: "Boundary F1", unit: "%", better: "higher" },
    recall1: { name: "Recall at 1", unit: "%", better: "higher" },
    recall5: { name: "Recall at 5", unit: "%", better: "higher" },
    medR: { name: "Median rank", unit: "score", better: "lower" },
  },
  async fetch() {
    return parsePaper(await pdfText(pdf));
  },
} satisfies Leaderboard;
