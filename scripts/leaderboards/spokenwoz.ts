// SpokenWOZ. Table 8, p. 9, and Table 7, p. 8.
// Page 7 defines INFORM, SUCCESS, BLEU and the combined score. Only SUCCESS measures task completion directly.
// Keep the two protocols distinct. Join the matching state tracking rows by exact system name.
// The text identifies ChatGPT as GPT-3.5-turbo without a snapshot date. InstructGPT003 uses text-davinci-003.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const pdf = "https://proceedings.neurips.cc/paper_files/paper/2023/file/7b16688a2b053a1b01474ab5c78ce662-Paper-Datasets_and_Benchmarks.pdf";
const id = "spokenwoz";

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
  const p9 = table(9, ["Table 8: Policy Optimization and End-to-end Modeling experimental results.", "Policy Optimization End-to-end Modeling", "INFORM SUCCESS BLEU Comb INFORM SUCCESS BLEU Comb"]);
  const p8 = table(8, ["Table 7: DST experimental results.", "Model JGA -w/o cross-turn slot", "ChatGPT (GPT-3.5-turbo)"]);
  const states = new Map<string, number[]>();
  for (const line of p8) {
    const match = line.match(/(?:^| )(UBAR|SPACE(?:\+WavLM(?:align)?)?|ChatGPT|InstructGPT003) (\d+\.\d+) (\d+\.\d+)$/);
    if (match) states.set(match[1], [Number(match[2]), Number(match[3])]);
  }
  if (states.size !== 6) throw new Error('SpokenWOZ state tracking labels changed');
  const rows: LeaderboardRow[] = [];
  for (const line of p9) {
    const result = line.match(/^(UBAR|GALAXY|SPACE(?:\+WavLM(?:align)?)?|ChatGPT|InstructGPT003) ((?:\d+\.\d+ ){7}\d+\.\d+)$/);
    if (!result) continue;
    const model = result[1];
    const [policyInform, policySuccess, policyBleu, policyCombined, inform, score, bleu, combined] = result[2].split(' ').map(Number);
    const metrics: Record<string, number> = { policyInform, policySuccess, policyBleu, policyCombined, inform, bleu, combined };
    const state = states.get(model);
    if (state) [metrics.jga, metrics.noCross] = state;
    else if (model !== 'GALAXY') throw new Error('Missing tracking result for ' + model);
    const setting = model === 'ChatGPT' || model === 'InstructGPT003' ? 'Zero-shot' : 'Supervised';
    rows.push({ model, setting, score, metrics });
  }
  if (rows.length !== 7) throw new Error(`${id}: expected 7 model rows`);
  return checked(rows, 7);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=9',
  feed: pdf,
  terms: "Public results from the authors' paper, Table 8, p. 9, and Table 7, p. 8. See the source for terms and attribution. https://neurips.cc/virtual/2023/poster/73427",
  headline: "End-to-end SUCCESS measures how often a system answers every request without a supplied dialogue state. Policy optimization uses a supplied state.",
  stats: {
    inform: { name: "End-to-end INFORM", unit: "%", better: "higher" },
    policyInform: { name: "Policy INFORM", unit: "%", better: "higher" },
    policySuccess: { name: "Policy SUCCESS", unit: "%", better: "higher" },
    bleu: { name: "End-to-end BLEU", unit: "score", better: "higher" },
    combined: { name: "End-to-end combined score", unit: "score", better: "higher" },
    policyBleu: { name: "Policy BLEU", unit: "score", better: "higher" },
    policyCombined: { name: "Policy combined score", unit: "score", better: "higher" },
    jga: { name: "Dialogue state joint goal accuracy", unit: "%", better: "higher" },
    noCross: { name: "Joint goal accuracy without cross-turn slots", unit: "%", better: "higher" },
  },
  async fetch() {
    return parsePaper(await pdfText(pdf));
  },
} satisfies Leaderboard;
