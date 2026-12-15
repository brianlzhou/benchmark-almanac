// October Table 4 repeats June Table 3 and adds two columns. Never read the SWE-bench table.
import type { Leaderboard } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://assets.anthropic.com/m/1cd9d098ac3e6467/original/Claude-3-Model-Card-October-Addendum.pdf';
export default {
  benchmark: 'internal-agentic-coding-evaluation-anthropic',
  url: feed + '#page=4',
  feed,
  static: 'paper',
  host: 'Anthropic',
  terms: 'Anthropic publishes its internal coding results in the October 2024 Claude 3 model card addendum.',
  headline: 'Percentage of pull request problems where the final solution passed every hidden test in Anthropic’s agentic loop.',
  reference: ['Anthropic internal agentic loop'],
  aliases: {
    'Claude 3.5 Sonnet (New)': 'claude-3-5-sonnet-october-2024',
    'Claude 3.5 Sonnet': 'claude-3-5-sonnet',
  },
  async fetch() {
    const pages = (await pdfText(feed)).split('\f');
    if (!pages[0]?.replace(/\s+/g, ' ').includes('Model Card Addendum: Claude 3.5 Haiku and Upgraded Claude 3.5 Sonnet'))
      throw new Error('Review the Claude 3 addendum edition');
    const page = pages[3] ?? '';
    const lines = page.split('\n').map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
    const caption = 'Table 4 Internal agentic coding evaluation results.';
    const i = lines.findIndex(s => s.startsWith(caption));
    if (i < 3 || lines.filter(s => s.startsWith(caption)).length !== 1 ||
        lines[i - 3] !== 'Claude 3.5 Claude 3.5 Claude 3.5 Claude 3 Claude 3 Claude 3' ||
        lines[i - 2] !== 'Sonnet (New) Haiku Sonnet Opus Sonnet Haiku' ||
        lines[i - 1] !== '% of problems which pass all tests 78% 74% 64% 38% 21% 17%')
      throw new Error('Review Anthropic Table 4 columns or scores');
    const scores = [...lines[i - 1].matchAll(/(\d+)%/g)];
    return ['Claude 3.5 Sonnet (New)', 'Claude 3.5 Haiku', 'Claude 3.5 Sonnet',
      'Claude 3 Opus', 'Claude 3 Sonnet', 'Claude 3 Haiku'].map((model, j) => ({
      model, score: Number(scores[j][1]), harness: 'Anthropic internal agentic loop',
    }));
  },
} satisfies Leaderboard;
