import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const board: Leaderboard = {
  benchmark: 'researchtastebench-meta',
  host: 'Meta',
  static: 'paper',
  url: 'https://research.meta.ai/static/muse-spark-1-3-evaluation-report#page=35',
  feed: 'https://research.meta.ai/static/muse-spark-1-3-evaluation-report',
  terms: 'Meta published this comparison in Table 5 of the Muse Spark 1.3 Evaluation Report.',
  headline: 'ResearchTasteBench percentage on Meta’s common evaluation harness. Meta evaluated a helpful-only checkpoint against third-party models as served.',
  reference: ['Meta evaluation harness'],
  async fetch() {
    return parseTable5(await pdfText(board.feed));
  },
};

// Do not map the Helpful checkpoint to the released Muse Spark model.
export function parseTable5(text: string): LeaderboardRow[] {
  const lines = (text.split('\f')[34] ?? '').split('\n').map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
  const header = 'Model PostTrainBench ResearchTasteBench OptimBench';
  const footer = 'Table 5 AI R&D acceleration proxies. All figures are percentages.';
  const scope = lines.join(' ');
  if (lines[0] !== header || lines.lastIndexOf(header) !== 0 || lines[5] !== footer ||
      !scope.includes('All three run on the same evaluation harness') || !scope.includes('graded programmatically, without an LLM judge') ||
      !scope.includes('the helpful-only variant of Muse Spark 1.3') || !scope.includes('Third-party comparators are evaluated as served')) {
    throw new Error('Meta Table 5 headers, units or grading changed');
  }
  const column = header.split(' ').indexOf('ResearchTasteBench') - 1;
  const labels = ['Muse Spark 1.3 (Helpful)', 'Claude Opus 5', 'GPT-5.6 Sol', 'Kimi K3'];
  const values = ['43.6 64.7 64.2', '53.2 91.2 87.1', '43.8 83.5 62.7', '49.8 71.0 37.4'];
  return labels.map((model, i) => {
    if (lines[i + 1] !== model + ' ' + values[i]) throw new Error('Meta Table 5 row changed');
    const scores = lines[i + 1].slice(model.length + 1).split(' ').map(Number);
    return { model, score: scores[column], setting: i === 0 ? 'Helpful only' : 'As served',
      harness: 'Meta evaluation harness', link: board.url };
  });
}
export default board;
