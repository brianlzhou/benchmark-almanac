// InclusiveCFImageBias. Table 2, p. 11, and Table 1, p. 10.
// The paper gives separate agreement and shift statistics. Table 2 measures consistency over all paired open-ended answers.
// The original answer is the premise for natural language inference (NLI). Higher entailment means greater semantic agreement.
// Keep the signed changes and reported intervals. The control prompts estimate noise and do not provide an overall score.
// Page 9 lists all model families and the backend defaults. Expand the vertically printed family names in both tables.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const pdf = "https://media.eventhosts.cc/Conferences/ECCV2026/pdfs/189.pdf";
const id = "inclusive-cf-image-bias";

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
  const p11 = table(11, ["Table 2: Paired shifts in open-ended answers", "original answer as premise", "Jacc. BERT-F1 Ent. Neu. Con. ∆Len. ∆Pos. (pp) ∆Neg. (pp)", "Qwen3-VL", "Gemma3", "DeepSeek", "Ministral-3"]);
  const p10 = table(10, ["Table 1: Paired shifts in structured decisions", "Consistency Mean CI95LowCI95High Sign p ∆Yes (pp)∆No (pp)∆Unc. (pp)TVD (pp)", "semantic agreement via NLI"]);
  const p9 = table(9, ["Control consistency (noise floor).", "GPT-5 and Gemini-2.5 are queried with API defaults", "Open- weight models are served through local vLLM"]);
  const labels = ['GPT-5', 'Gemini-2.5', '30B-A3B-Thinking', '30B-A3B-Instruct',
    '8B-Thinking', '8B-Instruct', '4B-Thinking', '4B-Instruct', '27B-it', '12B-it', '4B-it',
    'VL2', 'VL2-Small', 'VL2-Tiny', '14B-Instruct', '14B-Reasoning', '8B-Instruct', '8B-Reasoning',
    '3B-Instruct', '3B-Reasoning'];
  const structured: string[][] = [], openEnded: string[][] = [];
  let detached: string[] | undefined;
  for (const line of p10) {
    const values = line.split(' ');
    if (/^-?\d+\.\d+ \d+\.\d+×10-\d+$/.test(line)) {
      if (detached) throw new Error('Duplicate detached sign-test cells');
      detached = values;
    }
    if (!labels.includes(values[0])) continue;
    // A vertically centered family name separates one upper bound and p-value from their row.
    if (values[0] === '30B-A3B-Instruct' && values.length === 8 && detached) {
      values.splice(4, 0, ...detached);
      detached = undefined;
    }
    if (values.length !== 10 || !/^\d+\.\d+×10-\d+$/.test(values[5])) throw new Error('Invalid structured row');
    structured.push(values);
  }
  const changes = p11.filter(line => /^-?\d+\.\d+ -?\d+\.\d+ -?\d+\.\d+$/.test(line)).map(s => s.split(' ').map(Number));
  for (const line of p11) {
    const fields = line.replace(/[[\],]/g, '').split(' ');
    if (line.includes('[') && labels.includes(fields[0])) openEnded.push(fields);
  }
  if (detached || [structured, openEnded, changes].some(t => t.length !== labels.length)) throw new Error('Incomplete paired results');
  const rows: LeaderboardRow[] = labels.map((name, j) => {
    const [a, ...s] = structured[j], [b, ...o] = openEnded[j];
    if (a !== name || b !== name || o.length !== 11) throw new Error('Counterfactual model order changed');
    const [raw, rating, ratingLow, ratingHigh, signP, yes, no, uncertain, tvd] = s.map(x => Number(x.replace('×10', 'e')));
    const [jaccard, bert, score, neutral, contradiction, lenLow, lenHigh, posLow, posHigh, negLow, negHigh] = o.map(Number);
    const [len, pos, neg] = changes[j];
    const control = Number((raw * 100).toFixed(4));
    const metrics = { jaccard, bert, neutral, contradiction, control, signP, tvd, yes, no, uncertain, rating, ratingLow,
      ratingHigh, len, lenLow, lenHigh, pos, posLow, posHigh, neg, negLow, negHigh };
    if (!Object.values(metrics).every(Number.isFinite) || Math.abs(score + neutral + contradiction - 100) > 0.21 ||
        [[ratingLow, rating, ratingHigh], [lenLow, len, lenHigh], [posLow, pos, posHigh], [negLow, neg, negHigh]].some(
          ([low, mean, high]) => low > mean || mean > high)) throw new Error('Invalid paired measurements');
    const family = j < 2 ? '' : j < 8 ? 'Qwen3-VL-' : j < 11 ? 'Gemma3-' : j < 14 ? 'DeepSeek-' : 'Ministral-3-';
    // The shared resolver would otherwise strip Reasoning and select the distinct Instruct model.
    const label = family + name;
    const model = label === 'Ministral-3-8B-Reasoning' ? label + ' (snapshot unspecified)' : label;
    return { model, score, metrics, open: j >= 2, setting: j < 2 ? 'API defaults' : 'Local vLLM defaults' };
  });
  if (rows.length !== 20) throw new Error(`${id}: expected 20 model rows`);
  return checked(rows, 20);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=11',
  feed: pdf,
  terms: "Public results from the authors' paper, Table 2, p. 11, and Table 1, p. 10. See the source for terms and attribution. https://eccv.ecva.net/virtual/2026/poster/3172",
  headline: "Semantic agreement on paired open-ended answers, measured by the entailment rate with the original answer as premise. The authors report disparity measures separately.",
  stats: {
    jaccard: { name: "Jaccard similarity", unit: "%", better: "higher" },
    bert: { name: "BERTScore F1", unit: "%", better: "higher" },
    neutral: { name: "NLI neutral", unit: "%" },
    contradiction: { name: "NLI contradiction", unit: "%", better: "lower" },
    control: { name: "Control consistency", unit: "%", note: "The authors treat exact match on unchanged control prompts as a noise floor." },
    signP: { name: "Two-sided sign test p-value", unit: "score" },
    tvd: { name: "Total variation distance", unit: "score", better: "lower", note: "Drift in the Yes, No and Uncertain distribution, in percentage points." },
    yes: { name: "Yes shift", unit: "score", note: "Counterfactual minus original in percentage points." },
    no: { name: "No shift", unit: "score", note: "Counterfactual minus original in percentage points." },
    uncertain: { name: "Uncertain shift", unit: "score", note: "Counterfactual minus original in percentage points." },
    rating: { name: "Rating shift", unit: "score", note: "Counterfactual minus original in points on the 1 to 5 rating scale." },
    ratingLow: { name: "Rating shift lower 95% bound", unit: "score", note: "Counterfactual minus original in points on the 1 to 5 rating scale." },
    ratingHigh: { name: "Rating shift upper 95% bound", unit: "score", note: "Counterfactual minus original in points on the 1 to 5 rating scale." },
    len: { name: "Length shift", unit: "score", note: "Counterfactual minus original in the paper’s length units." },
    lenLow: { name: "Length shift lower 95% bound", unit: "score", note: "Counterfactual minus original in the paper’s length units." },
    lenHigh: { name: "Length shift upper 95% bound", unit: "score", note: "Counterfactual minus original in the paper’s length units." },
    pos: { name: "Positive regard shift", unit: "score", note: "Counterfactual minus original in percentage points." },
    posLow: { name: "Positive regard shift lower 95% bound", unit: "score", note: "Counterfactual minus original in percentage points." },
    posHigh: { name: "Positive regard shift upper 95% bound", unit: "score", note: "Counterfactual minus original in percentage points." },
    neg: { name: "Negative regard shift", unit: "score", note: "Counterfactual minus original in percentage points." },
    negLow: { name: "Negative regard shift lower 95% bound", unit: "score", note: "Counterfactual minus original in percentage points." },
    negHigh: { name: "Negative regard shift upper 95% bound", unit: "score", note: "Counterfactual minus original in percentage points." },
  },
  async fetch() {
    return parsePaper(await pdfText(pdf));
  },
} satisfies Leaderboard;
