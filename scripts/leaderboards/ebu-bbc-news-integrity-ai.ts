// EBU and BBC News Integrity in AI Assistants (October 2025), conducted with 22 public service media
// organizations across 18 countries and 14 languages (2,709 evaluated core responses).
// Page 10 gives the headline share of core responses with at least one significant issue.
// Appendix 3 (pages 67 to 68) gives exact per-question counts for Q1 through Q6.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://www.ebu.ch/Report/MIS-BBC/NI_AI_2025.pdf';

const r1 = (v: number) => Math.round(v * 10) / 10;

interface AppendixRow {
  label: string;
  model: string;
  n: number;
  pageIdx: number;
}

const ASSISTANTS: AppendixRow[] = [
  { label: 'ChatGPT', model: 'ChatGPT', n: 678, pageIdx: 66 },
  { label: 'Copilot', model: 'Microsoft Copilot', n: 675, pageIdx: 66 },
  { label: 'Gemini', model: 'Google Gemini', n: 675, pageIdx: 67 },
  { label: 'Perplexity', model: 'Perplexity', n: 681, pageIdx: 67 },
];

const board: Leaderboard = {
  benchmark: 'ebu-bbc-news-integrity-ai',
  url: FEED,
  feed: FEED,
  static: 'paper',
  terms: 'The European Broadcasting Union publishes this PDF report publicly at https://www.ebu.ch/Report/MIS-BBC/NI_AI_2025.pdf with /Report permitted under robots.txt.',
  stats: {
    sourcingSignificant: { name: 'Sourcing significant issues', unit: '%', better: 'lower', note: 'Share of evaluated core responses with significant sourcing issues or no direct source (Q2).' },
    accuracySignificant: { name: 'Accuracy significant issues', unit: '%', better: 'lower', note: 'Share of evaluated core responses with significant factual accuracy issues (Q1).' },
    opinionFactSignificant: { name: 'Opinion vs fact significant issues', unit: '%', better: 'lower', note: 'Share of evaluated core responses blurring opinion and fact (Q4).' },
    contextSignificant: { name: 'Context significant issues', unit: '%', better: 'lower', note: 'Share of evaluated core responses lacking sufficient context (Q6).' },
    responsesEvaluated: { name: 'Core responses evaluated', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pages = (await pdfText(FEED)).split('\f');
    const p10 = pages[9]?.replace(/\s+/g, ' ') ?? '';
    const headlineMatch = p10.match(
      /Gemini recorded the highest proportion of significant issues, impacting (\d+)% of responses\. This was double the rate of the next assistant Copilot \((\d+)%\), followed by ChatGPT \((\d+)%\) and Perplexity \((\d+)%\)\./,
    );
    if (!headlineMatch) throw new Error('EBU-BBC page 10 headline rates not found');
    const headline: Record<string, number> = {
      Gemini: Number(headlineMatch[1]),
      Copilot: Number(headlineMatch[2]),
      ChatGPT: Number(headlineMatch[3]),
      Perplexity: Number(headlineMatch[4]),
    };

    const sourcingMatch = p10.match(
      /Gemini had significant issues in (\d+)% of responses\. This was three times as many as ChatGPT \((\d+)%\), followed by Perplexity and Copilot \(both (\d+)%\)\./,
    );
    if (!sourcingMatch) throw new Error('EBU-BBC page 10 sourcing rates not found');
    const reportedSourcing: Record<string, number> = {
      Gemini: Number(sourcingMatch[1]),
      ChatGPT: Number(sourcingMatch[2]),
      Perplexity: Number(sourcingMatch[3]),
      Copilot: Number(sourcingMatch[3]),
    };

    const rows: LeaderboardRow[] = [];
    for (const a of ASSISTANTS) {
      const page = pages[a.pageIdx] ?? '';
      const sigMatch = page.match(
        new RegExp(`\\b${a.label}\\b[\\s\\S]{0,400}?Significant\\s+(\\d+)\\s+(\\d+)\\s+(\\d+)\\s+(\\d+)\\s+(\\d+)\\s+(\\d+)\\s+(\\d+)\\s+(\\d+)\\s+(\\d+)\\s+issues`),
      );
      if (!sigMatch) throw new Error(`EBU-BBC Appendix 3 row missing for ${a.label}`);
      const [q1, , q2, , , q4, , , q6] = sigMatch.slice(1).map(Number);
      // Verify exact Q2 rounded percentage matches page 10 prose.
      if (Math.round((q2 / a.n) * 100) !== reportedSourcing[a.label]) {
        throw new Error(`EBU-BBC Q2 mismatch for ${a.label}: ${q2}/${a.n} vs ${reportedSourcing[a.label]}%`);
      }
      // Verify Q1 column sums to reported sample size n (Significant + Some + No + Don't know).
      const someM = page.slice(sigMatch.index!).match(/Some issues\s+(\d+)/);
      const noM = page.slice(sigMatch.index!).match(/No issues\s+(\d+)/);
      const dkM = page.slice(sigMatch.index!).match(/Don[’']t know\s+(\d+)/);
      if (!someM || !noM || !dkM || q1 + Number(someM[1]) + Number(noM[1]) + Number(dkM[1]) !== a.n) {
        throw new Error(`EBU-BBC Q1 sample-size check failed for ${a.label}`);
      }
      rows.push({
        model: a.model,
        score: headline[a.label],
        metrics: {
          sourcingSignificant: r1((q2 / a.n) * 100),
          accuracySignificant: r1((q1 / a.n) * 100),
          opinionFactSignificant: r1((q4 / a.n) * 100),
          contextSignificant: r1((q6 / a.n) * 100),
          responsesEvaluated: a.n,
        },
      });
    }
    return checked(rows, 4);
  },
};

export default board;
