// OpenAI's one-H100 variant only. Table 5 also prints v4 results, which belong in a separate table.
import type { Leaderboard } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://deploymentsafety.openai.com/gpt-6-3-astra/gpt-6-3-astra.pdf';
export default {
  benchmark: 'nanogpt-speedrun',
  url: feed + '#page=31',
  feed,
  static: 'paper',
  host: 'OpenAI',
  terms: 'OpenAI prints its NanoGPT results in Table 5 and identifies the evaluation versions in Figure 11.',
  headline: 'OpenAI version 5 reports the mean percentage of baseline training time saved at the target quality. Agents have two hours on one H100.',
  reference: ['OpenAI NanoGPT v5'],
  async fetch() {
    const pages = (await pdfText(feed)).split('\f').map(p => p.replace(/\s+/g, ' '));
    const table = pages[30] ?? '';
    const scope = pages[33] ?? '';
    const start = 'Table 5: Research engineering and model-training results. Evaluation and GPT-5.6 GPT-6 GPT-6.1 GPT-6.2 GPT-6.2 GPT-6.3 Metric Sol Astra Terra Sol Astra Astra measure';
    const scores = 'mean share of NanoGPT baseline training 9.69% 7.73% 11.53% 14.59% 42.87% 89.43% Secondary time saved';
    if (!pages[0]?.includes('GPT-6.3 Astra System Card 2026-12-11') ||
        !table.includes(start) || table.split('NanoGPT baseline training').length !== 2 ||
        !table.includes(scores) ||
        !scope.includes('two hours of development time and access to one H100 GPU') ||
        !scope.includes('Figure 11: NanoGPT') ||
        !scope.includes('GPT-6.3 Astra and both GPT-6.2 models used version 5. Earlier models used version 4.'))
      throw new Error('Review the NanoGPT metric, model columns and version boundary');
    const values = [...table.split('NanoGPT baseline training ')[1].split(' Secondary')[0].matchAll(/(\d+\.\d+)%/g)];
    if (values.length !== 6) throw new Error('Review NanoGPT score count');
    return ['GPT-6.2 Sol', 'GPT-6.2 Astra', 'GPT-6.3 Astra'].map((model, i) => ({
      model, harness: 'OpenAI NanoGPT v5', setting: '2 hours, one H100', score: Number(values[i + 3][1]),
    }));
  },
} satisfies Leaderboard;
