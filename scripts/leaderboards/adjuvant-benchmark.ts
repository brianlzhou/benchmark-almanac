// Adjuvant-Benchmark. Authors’ README, Evaluation of Adjuvant Open-ended Q&A and Evaluation of Hallucination Rejection, lines 130 to 644.
// Read the authors’ LLM Score Avg. Keep the two judge panels, similarity measures and matching rejection measurements.
// The ten experiments refer only to rejection. The source does not identify the type of uncertainty.
// The experimental settings contradict three model labels in the table. Do not infer the actual checkpoints.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const feed = "https://raw.githubusercontent.com/banjiuyufen/Adjuvant-Benchmark/main/README.md";
const id = "adjuvant-benchmark";

export function parsePaper(text: string): LeaderboardRow[] {
  for (const field of ["Evaluation Result of Adjuvants Open-ended Q&amp;A", "Evaluation of Hallucination Rejection Capabilities (Conducted ten experiments)", "using a scale from 0 to 10"]) {
    if (!text.includes(field)) throw new Error(`${id}: missing ${field}`);
  }
  const data = tables(text).map(table => table.map(row => row.map(c => c.text)));
  const qa = data.find(t => t[0]?.join('|') === '|STS Score|Bert Score|LLM Score (GPT-4o)|LLM Score (DeepSeek-R1)|LLM Score Avg');
  const rejection = data.find(t => t[0]?.join('|') === 'Model Category|Question HRR (%)|Answer HRR (%)|Overall HRR (%)');
  if (!qa || !rejection || qa[1]?.join('|') !== '|||SS|RS|IS|SS|RS|IS|') throw new Error('Adjuvant-Benchmark columns changed');
  const rates = new Map<string, Record<string, number>>();
  for (const [name, ...cells] of rejection.slice(1)) {
    if (!cells.length && name.endsWith('MLLMs')) continue;
    const model = name === 'Gemini 2.5 Pro' ? 'Gemini2.5-Pro' : name;
    if (cells.length !== 3 || rates.has(model)) throw new Error('Unexpected rejection row');
    const numbers = cells.flatMap(c => {
      const match = /^(\d+\.\d+)% \(± (\d+\.\d+)%\)$/.exec(c);
      if (!match || Number(match[1]) > 100 || Number(match[2]) > 100) throw new Error('Invalid rejection measurement');
      return [Number(match[1]), Number(match[2])];
    });
    const [qHrr, qSpread, aHrr, aSpread, allHrr, allSpread] = numbers;
    rates.set(model, { qHrr, qSpread, aHrr, aSpread, allHrr, allSpread });
  }
  const rows: LeaderboardRow[] = [];
  let open: boolean | undefined;
  let setting: string | undefined;
  const conflicts = new Set(['Gemini2.0-Pro', 'Gemini2.5-Pro', 'Internvl3.0-78B']);
  for (const [model, ...cells] of qa.slice(2)) {
    if (!cells.length) {
      if (model === 'Closed-source MLLMs' || model === 'Open-source MLLMs') {
        open = model === 'Open-source MLLMs';
        setting = undefined;
      } else if (['Inference Models', 'Think Models', 'Domain-Specific Models'].includes(model)) {
        setting = model;
      } else throw new Error('Unknown group in Adjuvant-Benchmark');
      continue;
    }
    if (model === 'Average' || conflicts.has(model)) continue;
    if (!setting || open === undefined || cells.length !== 9 ||
        !cells.every((s,j) => /^\d+\.\d+$/.test(s) && Number(s) <= (j < 2 ? 1 : 10))) throw new Error('Invalid QA row');
    const [sts, bert, gptS, gptR, gptI, deepS, deepR, deepI, score] = cells.map(Number);
    rows.push({ model, score, setting, open, metrics: { sts, bert, gptS, gptR, gptI, deepS, deepR, deepI, ...rates.get(model) } });
  }
  if (rates.size !== 11 || rows.filter(r => r.metrics?.allHrr !== undefined).length !== 10) {
    throw new Error('Rejection model coverage changed');
  }
  return checked(rows, 27);
}

export default {
  benchmark: id,
  static: 'paper',
  url: "https://github.com/banjiuyufen/Adjuvant-Benchmark#evaluation-of-adjuvant-open-ended-qa",
  feed,
  terms: "The authors publish the result tables in their README. They license code under Apache 2.0 and the underlying dataset under CC BY-NC 4.0. https://github.com/banjiuyufen/Adjuvant-Benchmark#license",
  headline: "The authors report the average judge score from 0 to 10 across the open-ended questions. The hallucination rejection results are separate percentages.",
  aliases: {"LLaVA1.5-7B": "llava-v1-5-7b", "Claude3.7": "claude-3-7-sonnet"},
  parts: {
    qHrr: { name: "Questions rejection rate", unit: "%", better: "higher", note: "Hallucination rejection rate over ten experiments.", group: "Hallucination rejection" },
    aHrr: { name: "Answers rejection rate", unit: "%", better: "higher", note: "Hallucination rejection rate over ten experiments.", group: "Hallucination rejection" },
  },
  stats: {
    sts: { name: "Semantic textual similarity", unit: "score", better: "higher" },
    bert: { name: "BERTScore", unit: "score", better: "higher" },
    gptS: { name: "GPT-4o similarity", unit: "score", better: "higher", note: "The judge gives a score from 0 to 10." },
    gptR: { name: "GPT-4o rationality", unit: "score", better: "higher", note: "The judge gives a score from 0 to 10." },
    gptI: { name: "GPT-4o inclusiveness", unit: "score", better: "higher", note: "The judge gives a score from 0 to 10." },
    deepS: { name: "DeepSeek-R1 similarity", unit: "score", better: "higher", note: "The judge gives a score from 0 to 10." },
    deepR: { name: "DeepSeek-R1 rationality", unit: "score", better: "higher", note: "The judge gives a score from 0 to 10." },
    deepI: { name: "DeepSeek-R1 inclusiveness", unit: "score", better: "higher", note: "The judge gives a score from 0 to 10." },
    qSpread: { name: "Questions rejection spread", unit: "score", note: "The ± value in percentage points over ten experiments. The table does not specify the interval type." },
    aSpread: { name: "Answers rejection spread", unit: "score", note: "The ± value in percentage points over ten experiments. The table does not specify the interval type." },
    allHrr: { name: "Overall rejection rate", unit: "%", better: "higher", note: "Hallucination rejection rate over ten experiments." },
    allSpread: { name: "Overall rejection spread", unit: "score", note: "The ± value in percentage points over ten experiments. The table does not specify the interval type." },
  },
  async fetch() {
    return parsePaper(await fetchText(feed));
  },
} satisfies Leaderboard;
