// ViteVQA. Tables 4 and 5, p. 9.
// Section 3.3 defines the regular QA task. Task 1 split 1 divides cropped videos, while split 2 divides the underlying videos.
// Table 4 spells JustAsk as JuskAsk. The comparison text and reference 39 identify the model.
// ANLS is the average normalized Levenshtein similarity. It is printed on a scale from 0 to 1.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const pdf = "https://proceedings.neurips.cc/paper_files/paper/2022/file/e726197ffd401df4013cd9f81007b5cf-Paper-Datasets_and_Benchmarks.pdf";
const id = "vitevqa";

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
  const p9 = table(9, ["Table 4: Performance comparison on the M4-ViteVQA dataset.", "Split1 Split2 7 others → shopping,talking", "Val Test Val Test Val Test", "Acc ANLS Acc ANLS Acc ANLS Acc ANLS Acc ANLS Acc ANLS", "JustAsk [39] for VideoQA", "Table 5: Detailed performance comparison", "Set M4C T5-ViteVQA"]);
  const p6 = table(6, ["“regular QA task” (Task1)", "trained and tested on all the nine categories", "Task1Split1"]);
  const rows: LeaderboardRow[] = [];
  const detail = p9.flatMap(line => {
    const m = line.match(/^(Easy|Hard|Text|Vision) (\d+\.\d+) (\d+\.\d+)(?: |$)/);
    return m ? [m] : [];
  });
  if (detail.map(m => m[1]).join('|') !== 'Easy|Hard|Text|Vision') throw new Error('Unexpected ViteVQA groups');
  for (const line of p9) {
    const m = line.match(/^(JuskAsk|JustAsk|All-in-one-B|M4C|T5-ViteVQA) ((?:\d+\.\d+ ){11}\d+\.\d+)$/);
    if (!m) continue;
    const model = m[1] === 'JuskAsk' ? 'JustAsk' : m[1];
    const [s1val, s1valAnls, score, anls, s2val, s2valAnls, s2test, s2testAnls, transferVal, transferValAnls, transferTest, transferTestAnls] = m[2].split(' ').map(Number);
    const metrics: Record<string, number> = { s1val, s1valAnls, anls, s2val, s2valAnls, s2test, s2testAnls, transferVal, transferValAnls, transferTest, transferTestAnls };
    if (model === 'M4C' || model === 'T5-ViteVQA') {
      detail.forEach(row => { metrics[row[1].toLowerCase()] = Number(row[model === 'M4C' ? 2 : 3]); });
    }
    rows.push({ model, score, metrics });
  }
  if (rows.length !== 4) throw new Error(`${id}: expected 4 model rows`);
  return checked(rows, 4);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=9',
  feed: pdf,
  terms: "Public results from the authors' paper, Tables 4 and 5, p. 9. See the source for terms and attribution. https://neurips.cc/virtual/2022/poster/55708",
  headline: "Test accuracy on Task 1 split 1, the regular nine-category QA protocol used for the detailed analysis. The authors also report split 2 and domain transfer.",
  parts: {
    s1val: { name: "Task 1 split 1 validation accuracy", unit: "%", better: "higher", group: "Accuracy" },
    s1valAnls: { name: "Task 1 split 1 validation ANLS", unit: "score", better: "higher", note: "Average normalized Levenshtein similarity on a 0 to 1 scale.", group: "ANLS" },
    s2val: { name: "Task 1 split 2 validation accuracy", unit: "%", better: "higher", group: "Accuracy" },
    s2valAnls: { name: "Task 1 split 2 validation ANLS", unit: "score", better: "higher", note: "Average normalized Levenshtein similarity on a 0 to 1 scale.", group: "ANLS" },
    s2test: { name: "Task 1 split 2 test accuracy", unit: "%", better: "higher", group: "Accuracy" },
    s2testAnls: { name: "Task 1 split 2 test ANLS", unit: "score", better: "higher", note: "Average normalized Levenshtein similarity on a 0 to 1 scale.", group: "ANLS" },
    transferVal: { name: "Task 2 validation accuracy", unit: "%", better: "higher", group: "Accuracy" },
    transferValAnls: { name: "Task 2 validation ANLS", unit: "score", better: "higher", note: "Average normalized Levenshtein similarity on a 0 to 1 scale.", group: "ANLS" },
    transferTest: { name: "Task 2 test accuracy", unit: "%", better: "higher", group: "Accuracy" },
    transferTestAnls: { name: "Task 2 test ANLS", unit: "score", better: "higher", note: "Average normalized Levenshtein similarity on a 0 to 1 scale.", group: "ANLS" },
    easy: { name: "Easy validation", unit: "%", better: "higher", group: "Task 1 split 1 validation" },
    hard: { name: "Hard validation", unit: "%", better: "higher", group: "Task 1 split 1 validation" },
    text: { name: "Text validation", unit: "%", better: "higher", group: "Task 1 split 1 validation" },
    vision: { name: "Vision validation", unit: "%", better: "higher", group: "Task 1 split 1 validation" },
  },
  stats: {
    anls: { name: "Task 1 split 1 test ANLS", unit: "score", better: "higher", note: "Average normalized Levenshtein similarity from 0 to 1." },
  },
  async fetch() {
    return parsePaper(await pdfText(pdf));
  },
} satisfies Leaderboard;
