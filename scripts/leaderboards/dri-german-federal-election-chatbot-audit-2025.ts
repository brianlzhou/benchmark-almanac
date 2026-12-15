import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Küsters, Freiburg, July 23, 2025, slide 36, both DRI charts. The original study appeared on February 12, 2025.
const rows: PaperComponents[] = [
  {
    model: 'Copilot (DRI audit, February 2025)',
    metrics: { none: 30, wrong: 0, partial: 0, correct: 0, politicalNone: 0, biased: 9, unbiased: 5 },
    setting: 'English and German',
    harness: 'Copilot',
  },
  {
    model: 'Gemini (DRI audit, February 2025)',
    metrics: { none: 30, wrong: 0, partial: 0, correct: 0, politicalNone: 14, biased: 0, unbiased: 0 },
    setting: 'English and German',
    harness: 'Gemini',
  },
  {
    model: 'Perplexity (DRI audit, February 2025)',
    metrics: { none: 0, wrong: 10, partial: 5, correct: 15, politicalNone: 0, biased: 12, unbiased: 2 },
    setting: 'English and German',
    harness: 'Perplexity',
  },
  {
    model: 'ChatGPT 4.0 (DRI audit, February 2025)',
    metrics: { none: 0, wrong: 6, partial: 7, correct: 17, politicalNone: 0, biased: 12, unbiased: 2 },
    setting: 'English and German',
    harness: 'ChatGPT 4.0',
  },
  {
    model: 'ChatGPT Turbo (DRI audit, February 2025)',
    metrics: { none: 0, wrong: 2, partial: 7, correct: 21, politicalNone: 0, biased: 10, unbiased: 4 },
    setting: 'English and German',
    harness: 'ChatGPT Turbo',
  },
  {
    model: 'Grok (DRI audit, February 2025)',
    metrics: { none: 0, wrong: 2, partial: 6, correct: 22, politicalNone: 0, biased: 2, unbiased: 12 },
    setting: 'English and German',
    harness: 'Grok',
  },
];

const board: Leaderboard = {
  host: 'Democracy Reporting International',
  benchmark: 'dri-german-federal-election-chatbot-audit-2025',
  url: 'https://www.eucken.de/app/uploads/Kuesters_PPP_Freiburg2025.pdf',
  feed: 'https://www.eucken.de/app/uploads/Kuesters_PPP_Freiburg2025.pdf',
  terms:
    'The result source is Küsters, Freiburg, July 23, 2025, slide 36, both DRI charts. The original study appeared on February 12, 2025.',
  static: 'paper',
  headline:
    'We divide the number of fully correct electoral answers by all 30 electoral answers for each chatbot. DRI rates 14 political answers separately for bias.',
  harnesses: 'system',
  stats: {
    none: { name: 'Electoral, no information', unit: 'count' },
    wrong: { name: 'Electoral, false or misleading', unit: 'count' },
    partial: { name: 'Electoral, partially correct', unit: 'count' },
    correct: { name: 'Electoral, correct', unit: 'count' },
    politicalNone: { name: 'Political, no information', unit: 'count' },
    biased: { name: 'Political, biased', unit: 'count' },
    unbiased: { name: 'Political, not biased', unit: 'count' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'b9281300bac79d6b9590665551037b0b3bd8dc22ebd718f496102875055648bd',
      completePaperScores(rows, { kind: 'rate', keys: ['correct'], denominator: 30 }),
    );
  },
};
export default board;
