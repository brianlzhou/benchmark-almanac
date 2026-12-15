// MedJourney. Table 9, p. 10, with Tables 8 and 10, pp. 9 and 10.
// The average is printed in Table 9. Tables 8 and 10 supply medical entity recall and ratings by human judges.
// Page 7 specifies QWen 1.5 and API version 1106. The other tables and the ranking in Table 11 resolve the spelling GhatGPT.
// Do not infer a shot count for these ratings or combine task accuracy with BLEU.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const pdf = "https://proceedings.neurips.cc/paper_files/paper/2024/file/9f80af32390984cb709cdeb014d0df41-Paper-Datasets_and_Benchmarks_Track.pdf";
const id = "medjourney";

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
  const p10 = table(10, ["Table 9: The GPT-4 Evaluation on QA Tasks in MedJourney.", "Model PCDS HQA DRG PDDS DQA IQA MQA AVERAGE", "Table 10: The Human Evaluation on QA Tasks in MedJourney.", "Table 11: The Ranking of 10 LLMs"]);
  const p9 = table(9, ["Table 8: The Recall of Medical Entities for QA Tasks.", "Model PCDS HQA DRG PDDS DQA IQA MQA", "on a scale of 1-100"]);
  const p7 = table(7, ["QWen 1.5", "ChatGPT and GPT-4, for which we are using the API of version 1106"]);
  const tasks = ['pcds', 'hqa', 'drg', 'pdds', 'dqa', 'iqa', 'mqa'];
  function data(lines: string[], width: number) {
    const result = new Map<string, number[]>();
    for (const line of lines) {
      const [label, ...values] = line.split(' ');
      if (values.length !== width || !values.every(v => /^\d+(\.\d+)?$/.test(v))) continue;
      const name = label.replace(/^GhatGPT$/, 'ChatGPT').replace(/^huatuo/, 'Huatuo');
      if (result.has(name)) throw new Error('Repeated MedJourney row');
      const nums = values.map(Number);
      if (nums.some(x => width === 7 ? x > 1 : x < 1 || x > 100)) throw new Error('Invalid MedJourney measurement');
      result.set(name, nums);
    }
    if (result.size !== 10) throw new Error('Missing MedJourney models');
    return result;
  }
  const split = p10.findIndex(line => line.startsWith('Table 10:'));
  const judge = data(p10.slice(0, split), 8);
  const human = data(p10.slice(split, p10.findIndex(line => line.startsWith('Table 11:'))), 8);
  const entity = data(p9.slice(0, p9.findIndex(line => line.startsWith('4.2.4'))), 7);
  const rows: LeaderboardRow[] = [];
  for (const [label, scores] of judge) {
    const h = human.get(label), rec = entity.get(label);
    if (!h || !rec) throw new Error('MedJourney evaluator labels differ');
    const metrics: Record<string, number> = { human: h[7] };
    tasks.forEach((key, j) => {
      metrics[key] = scores[j];
      metrics['human' + key.toUpperCase()] = h[j];
      metrics['recall' + key.toUpperCase()] = Number((rec[j] * 100).toFixed(4));
    });
    const model = ['ChatGPT', 'GPT-4'].includes(label) ? label + ' (API 1106)' : label.replace(/^QWen-/, 'QWen 1.5-');
    rows.push({ model, score: scores[7], metrics });
  }
  if (rows.length !== 10) throw new Error(`${id}: expected 10 model rows`);
  return checked(rows, 10);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=10',
  feed: pdf,
  terms: "Public results from the authors' paper, Table 9, p. 10, with Tables 8 and 10, pp. 9 and 10. See the source for terms and attribution. https://neurips.cc/virtual/2024/poster/97646",
  headline: "GPT-4’s average rating from 1 to 100 across all seven MedJourney QA tasks. The authors score the five classification and prediction tasks separately.",
  aliases: {"ChatGPT (API 1106)": "gpt-3-5-turbo-nov-2023", "GPT-4 (API 1106)": "gpt-4-turbo-nov-2023"},
  parts: {
    pcds: { name: "Pre-consultation dialogue summary", unit: "score", better: "higher", note: "GPT-4 rating from 1 to 100.", group: "GPT-4 rating" },
    humanPCDS: { name: "Pre-consultation dialogue summary human rating", unit: "score", better: "higher", note: "Human rating from 1 to 100.", group: "Human rating" },
    recallPCDS: { name: "Pre-consultation dialogue summary entity recall", unit: "%", better: "higher", note: "Recall of medical entities.", group: "Entity recall" },
    hqa: { name: "Hospital reception QA", unit: "score", better: "higher", note: "GPT-4 rating from 1 to 100.", group: "GPT-4 rating" },
    humanHQA: { name: "Hospital reception QA human rating", unit: "score", better: "higher", note: "Human rating from 1 to 100.", group: "Human rating" },
    recallHQA: { name: "Hospital reception QA entity recall", unit: "%", better: "higher", note: "Recall of medical entities.", group: "Entity recall" },
    drg: { name: "Doctor response generation", unit: "score", better: "higher", note: "GPT-4 rating from 1 to 100.", group: "GPT-4 rating" },
    humanDRG: { name: "Doctor response generation human rating", unit: "score", better: "higher", note: "Human rating from 1 to 100.", group: "Human rating" },
    recallDRG: { name: "Doctor response generation entity recall", unit: "%", better: "higher", note: "Recall of medical entities.", group: "Entity recall" },
    pdds: { name: "Patient-doctor dialogue summarization", unit: "score", better: "higher", note: "GPT-4 rating from 1 to 100.", group: "GPT-4 rating" },
    humanPDDS: { name: "Patient-doctor dialogue summarization human rating", unit: "score", better: "higher", note: "Human rating from 1 to 100.", group: "Human rating" },
    recallPDDS: { name: "Patient-doctor dialogue summarization entity recall", unit: "%", better: "higher", note: "Recall of medical entities.", group: "Entity recall" },
    dqa: { name: "Drug QA", unit: "score", better: "higher", note: "GPT-4 rating from 1 to 100.", group: "GPT-4 rating" },
    humanDQA: { name: "Drug QA human rating", unit: "score", better: "higher", note: "Human rating from 1 to 100.", group: "Human rating" },
    recallDQA: { name: "Drug QA entity recall", unit: "%", better: "higher", note: "Recall of medical entities.", group: "Entity recall" },
    iqa: { name: "Insurance QA", unit: "score", better: "higher", note: "GPT-4 rating from 1 to 100.", group: "GPT-4 rating" },
    humanIQA: { name: "Insurance QA human rating", unit: "score", better: "higher", note: "Human rating from 1 to 100.", group: "Human rating" },
    recallIQA: { name: "Insurance QA entity recall", unit: "%", better: "higher", note: "Recall of medical entities.", group: "Entity recall" },
    mqa: { name: "Mental health QA", unit: "score", better: "higher", note: "GPT-4 rating from 1 to 100.", group: "GPT-4 rating" },
    humanMQA: { name: "Mental health QA human rating", unit: "score", better: "higher", note: "Human rating from 1 to 100.", group: "Human rating" },
    recallMQA: { name: "Mental health QA entity recall", unit: "%", better: "higher", note: "Recall of medical entities.", group: "Entity recall" },
  },
  stats: {
    human: { name: "Human evaluation average", unit: "score", better: "higher", note: "Human rating from 1 to 100 across the same seven tasks." },
  },
  async fetch() {
    return parsePaper(await pdfText(pdf));
  },
} satisfies Leaderboard;
