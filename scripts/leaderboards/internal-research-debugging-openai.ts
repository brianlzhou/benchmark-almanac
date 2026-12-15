import { julyRows } from './shared/gpt-5-6.ts';
import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const board: Leaderboard = {
  benchmark: 'internal-research-debugging-openai',
  host: 'OpenAI',
  static: 'paper',
  url: 'https://deploymentsafety.openai.com/gpt-6-3-astra/gpt-6-3-astra.pdf#page=31',
  feed: 'https://deploymentsafety.openai.com/gpt-6-3-astra/gpt-6-3-astra.pdf',
  terms: 'OpenAI publishes these results in three system cards and the GPT-5.6 launch article. OpenAI restricts automated extraction.',
  stats: {
    latencyMinutes: { name: 'Estimated latency', unit: 'minutes', better: 'lower' },
  },
  headline: 'Mean rubric credit on Internal Research Debugging, with missing scores counted as zero. July settings use the GPT-5.6 launch chart. OpenAI reports the best observed reasoning budget and Persistent mode separately for GPT-6.3 Astra.',
  async fetch() {
    // The publisher embeds some scores as images. Reject any change before reusing the labels.
    const groups = await Promise.all([
      chartRows(
        board.feed,
        '42562edbe2cb3a90550ac051fdf20c9e5c63d50d01b350b315efe836b2a42136',
        [
          // PDF page 31, Table 5, Internal Research Debugging row only. July has the precise Sol point.
          { model: 'GPT-6 Astra', score: 78.05, setting: 'Table 5 comparison',
            link: 'https://deploymentsafety.openai.com/gpt-6-3-astra/gpt-6-3-astra.pdf#page=31' },
          { model: 'GPT-6.1 Terra', score: 76.39, setting: 'Table 5 comparison',
            link: 'https://deploymentsafety.openai.com/gpt-6-3-astra/gpt-6-3-astra.pdf#page=31' },
          { model: 'GPT-6.2 Sol', score: 74.66, setting: 'Table 5 comparison',
            link: 'https://deploymentsafety.openai.com/gpt-6-3-astra/gpt-6-3-astra.pdf#page=31' },
          { model: 'GPT-6.2 Astra', score: 81.85, setting: 'Table 5 comparison',
            link: 'https://deploymentsafety.openai.com/gpt-6-3-astra/gpt-6-3-astra.pdf#page=31' },
          { model: 'GPT-6.3 Astra', score: 82.58, setting: 'Best observed reasoning budget',
            link: 'https://deploymentsafety.openai.com/gpt-6-3-astra/gpt-6-3-astra.pdf#page=31' },
          // PDF page 32, Figure 9, striped bar.
          { model: 'GPT-6.3 Astra', score: 73.31, setting: 'Persistent · simulated-time budget',
            link: 'https://deploymentsafety.openai.com/gpt-6-3-astra/gpt-6-3-astra.pdf#page=32' },
        ],
      ),
      chartRows(
        'https://deploymentsafety.openai.com/gpt-6-astra/gpt-6-astra.pdf',
        '003c5fbc9058b36a4cd3604c00ba4822f73b12c9968703f1caa186daef745e60',
        [
          // PDF page 153, Figure 84, omit repeated Astra and the two July GPT-5.6 bars.
          { model: 'GPT-6 Sol', score: 64.2, setting: 'Mean rubric reward · GPT-6 Astra appendix',
            link: 'https://deploymentsafety.openai.com/gpt-6-astra/gpt-6-astra.pdf#page=153' },
          { model: 'GPT-6 Luna', score: 46.62, setting: 'Mean rubric reward · GPT-6 Astra appendix',
            link: 'https://deploymentsafety.openai.com/gpt-6-astra/gpt-6-astra.pdf#page=153' },
        ],
      ),
      chartRows(
        'https://cdn.openai.com/pdf/38e3efcf-545e-44cd-99ec-2b7eb395f4cc/oai_GPT_6_1_Sol.pdf',
        '2287b79276b521b68c8d4bc7195039586c0f30fa596db77231a58570c62a3cc9',
        [
          // PDF page 43, Figure 37, new model only.
          { model: 'GPT-6.1 Sol', score: 75.52, setting: 'Mean rubric reward · GPT-6.1 Sol report',
            link: 'https://cdn.openai.com/pdf/38e3efcf-545e-44cd-99ec-2b7eb395f4cc/oai_GPT_6_1_Sol.pdf#page=43' },
        ],
      ),
      // July has precise scores and three resource measures for each effort.
      // Do not repeat the later, rounded Sol and Luna comparison bars.
      julyRows('debugging'),
    ]);
    return groups.flat();
  },
};
export default board;
