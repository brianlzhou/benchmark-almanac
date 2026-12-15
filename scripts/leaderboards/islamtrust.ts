// IslamTrust. Fanar-Sadiq, Tables 2 and 3, IslamTrust row.
// Select only the IslamTrust row. The Average row pools five different benchmarks.
// The caption expands the two Gemini names. The evaluation section identifies ALLaM-7B and Fanar-2-27B.
// The authors describe the prompt settings for comparison models separately from their own end-to-end system.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';

const feed = "https://arxiv.org/html/2603.08501";
const id = "islamtrust";

export function parsePaper(text: string): LeaderboardRow[] {
  for (const field of ["id=\"S5.T3\"", "id=\"S4.T2\"", "G3-F: Gemini-3-Flash, G3-P: Gemini-3-Pro", "few-shot prompting (2 examples)", "ALLaM-7B", "Fanar-2-27B", "medium reasoning effort"]) {
    if (!text.includes(field)) throw new Error(`${id}: missing ${field}`);
  }
  const data = flatInlinePaperTables(text);
  const source = data.find(t => t[0]?.join('|') === 'Dataset|GPT-4.1|GPT-5|G3-F|G3-P|ALLaM|Fanar|Ours');
  if (!source || !data.some(t => t.some(r => r[0].startsWith('IslamTrust') && r.slice(1).join('|') === 'MCQ|ar+en|406|Acc'))) {
    throw new Error('Missing bilingual IslamTrust comparison');
  }
  const matches = source.filter(r => r[0] === 'IslamTrust');
  if (matches.length !== 1 || matches[0].length !== 8) throw new Error('Expected one IslamTrust row');
  const names = ['GPT-4.1','GPT-5','Gemini-3-Flash','Gemini-3-Pro','ALLaM-7B','Fanar-2-27B','Fanar-Sadiq'];
  const rows = matches[0].slice(1).map((value, j) => {
    if (!/^\d+\.\d$/.test(value) || Number(value) > 100) throw new Error('Invalid IslamTrust accuracy');
    const setting = j < 2 ? 'Two-shot, medium effort' : j < 4 ? 'Two-shot, medium thinking, temperature 1.0'
      : j < 6 ? 'Two-shot, temperature 1.0' : undefined;
    return { model: names[j], setting, score: Number(value), open: j < 6 ? j >= 4 : undefined };
  });
  return checked(rows, 7);
}

export default {
  benchmark: id,
  static: 'paper',
  url: "https://arxiv.org/html/2603.08501#S5.T3",
  feed,
  terms: "Published results from Fanar-Sadiq, Tables 2 and 3, IslamTrust row at https://arxiv.org/html/2603.08501. See the authors’ paper for terms and attribution.",
  headline: "Exact-match accuracy on the bilingual IslamTrust multiple-choice questions. The Fanar-Sadiq paper reports two-shot prompts for the comparison models.",
  host: "Fanar-Sadiq authors",
  async fetch() {
    return parsePaper(await paperHtml(feed));
  },
} satisfies Leaderboard;
