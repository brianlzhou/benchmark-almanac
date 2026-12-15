// CRAG-MM-Diagnostics. Figure 7a and 7b, p. 13.
// The supplementary text-only comparison gives each question the correct entity name. It is not a standard VQA run.
// Use printed numeric labels in panel a, checked against the two duplicated baselines in panel b.
// Panel b gives exact activation flags. Omit oracle rows where GT supplies the correct region.
// The judge runs three times. The paper gives no number of repeated model trials.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const pdf = "https://media.eventhosts.cc/Conferences/ECCV2026/pdfs/8937.pdf";
const id = "crag-mm-diagnostics";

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
  const p13 = table(13, ["QA Accuracy (%)", "(a) Generalized models (b) Ablations on grounded RAG components", "Fig. 7: Comparison of (a) generalized models and (b) RAG pipeline ablations", "All reports performance over all instances", "ambiguous", "disambiguated", "txt+img txt-only", "Reported scores are averaged over three runs of the judge.", "1.8-point gain from disambiguation", "improves results by 8.7"]);
  const p6 = table(6, ["Llama-3.2-11B [23] and the Qwen2.5-VL family", "GPT-5 and GPT-5-mini."]);
  const models = ['Llama 11B', 'Qwen 3B', 'Qwen 7B', 'Qwen 32B', 'Qwen 72B', 'GPT-5-mini', 'GPT-5'];
  const rows: LeaderboardRow[] = [];
  const chart = p13.slice(0, p13.findIndex(line => line.startsWith('(a) Generalized')));
  // The chart at left and table at right share lines. Remove the right-hand flags and cells.
  const labels = chart.map(line => line.split(/[✗✓]|GT /, 1)[0].trim());
  const counts = labels.filter(line => /^\d+\.\d \d+\.\d(?: |$)/.test(line));
  if (counts.length !== 8) throw new Error('Unexpected CRAG-MM chart label count');
  const pairs = counts.map(line => line.split(' ').slice(0, 2).map(Number));
  const gptSubsets = pairs.pop()!;
  let ambiguityGain = 0, textGain = 0;
  for (const [index, model] of models.entries()) {
    const line = labels.find(s => s.startsWith(model + ' '));
    if (!line) throw new Error('Missing CRAG-MM label for ' + model);
    const subset = model === 'GPT-5' ? gptSubsets : line.slice(model.length).match(/\d{2}\.\d/g)?.map(Number);
    if (!subset || subset.length !== 2) throw new Error('Missing CRAG-MM subset values');
    const [score, textOnly] = pairs[index];
    const [ambiguous, disambiguated] = subset;
    ambiguityGain += disambiguated - ambiguous;
    textGain += textOnly - score;
    rows.push({ model, setting: 'Parametric', score, metrics: { textOnly, ambiguous, disambiguated } });
  }
  if ((ambiguityGain / models.length).toFixed(1) !== '1.8' || (textGain / models.length).toFixed(1) !== '8.7') {
    throw new Error('CRAG-MM chart labels disagree with Section 6.2');
  }
  const flags = ['✗✗✗', '✗✓✗', '✗✗✓', '✗✓✓', '✓✓✓', 'GT✓✓'];
  const modes = ['Parametric', 'Image retrieval', 'Text retrieval', 'Image and text retrieval', 'Grounding with image and text retrieval'];
  let count = 0;
  for (const line of chart) {
    const match = line.match(/((?:GT|✗|✓) ?[✗✓] ?[✗✓]) (\d+\.\d) (-|\d+\.\d) (\d+\.\d) (\d+\.\d)$/);
    if (!match) continue;
    const n = count % flags.length;
    const base = rows[count < 6 ? 3 : 6];
    if (match[1].replace(/ /g, '') !== flags[n]) throw new Error('Retrieval flags changed');
    count++;
    if (n === 5) continue;
    const score = Number(match[2]);
    const metrics: Record<string, number> = { ambiguous: Number(match[4]), disambiguated: Number(match[5]) };
    if (match[3] !== '-') metrics.textOnly = Number(match[3]);
    if (n === 0) {
      if (base.score !== score || Object.keys(metrics).some(k => base.metrics?.[k] !== metrics[k])) {
        throw new Error('CRAG-MM parametric results disagree across panels');
      }
    } else {
      rows.push({ model: base.model, setting: modes[n], score, metrics });
    }
  }
  if (count !== 12) throw new Error('Incomplete CRAG-MM retrieval panel');
  if (rows.length !== 15) throw new Error(`${id}: expected 15 model rows`);
  return checked(rows, 15);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=13',
  feed: pdf,
  terms: "Public results from the authors' paper, Figure 7a and 7b, p. 13. See the source for terms and attribution. https://eccv.ecva.net/virtual/2026/poster/5125",
  headline: "End-to-end accuracy on all text-and-image questions. The settings distinguish parametric answers from image retrieval, text retrieval and grounding.",
  aliases: {"Llama 11B": "llama-3-2-11b", "Qwen 3B": "qwen2-5-vl-3b", "Qwen 7B": "qwen2-5-vl-7b", "Qwen 32B": "qwen2-5-vl-32b", "Qwen 72B": "qwen2-5-vl-72b"},
  parts: {
    ambiguous: { name: "Ambiguous questions", unit: "%", better: "higher", group: "Query wording" },
    disambiguated: { name: "Disambiguated questions", unit: "%", better: "higher", group: "Query wording" },
  },
  stats: {
    textOnly: { name: "Text-only accuracy", unit: "%", better: "higher", note: "The authors replace the image with the ground-truth entity name." },
  },
  async fetch() {
    return parsePaper(await pdfText(pdf));
  },
} satisfies Leaderboard;
