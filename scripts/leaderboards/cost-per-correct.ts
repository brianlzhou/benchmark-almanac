import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://zenodo.org/records/24269170/files/ai-agent-bench.pdf?download=1';

export default {
  benchmark: 'cost-per-correct',
  static: 'paper',
  url: 'https://zenodo.org/records/24269170',
  feed,
  terms: 'Karmendra Pandey reports this run on page 4 of the public Zenodo paper Guarded at the Door, Honest in Memory.',
  headline: 'Pandey reports US dollars per correct answer for the five-task Cost Per Correct run in the Argus Chat console. The total cost covers all five tasks.',
  costPer: 'run',
  stats: {
    cost: { name: 'Total cost', unit: 'usd', better: 'lower' },
    correct: { name: 'Correct answers', unit: 'count', better: 'higher' },
    tasks: { name: 'Tasks', unit: 'count' },
  },
  async fetch() {
    const pages = (await pdfText(feed)).split('\f').map(page => page.replace(/\s+/g, ' ').trim());
    const results = [...(pages[3] ?? '').matchAll(/Cost Per Correct runs through the same path,[^.]*?tokenecon accounting attached\. A verified console run \((Llama 3\.2 1B), (standard profile)\) answered (\d+) of (5) Cost Per Correct tasks correctly at a total cost of \$(0\.\d+) — \$(0\.\d+) per correct answer\./g)];
    if (!pages[0].includes('Karmendra Pandey') || !pages[3]?.includes('Argus Chat and the eval console.') ||
        results.length !== 1 || createHash('sha256').update(results[0][0]).digest('hex') !== 'b7ee54c3358fa887c23cb2b5aae9b53a7505b11c6b5ec2282533173640e6a893') {
      throw new Error('Cost Per Correct: changed five-task console result on page 4');
    }
    const [, model, profile, correct, tasks, total, score] = results[0];
    // The paper prints the unit price directly. It does not identify the base or instruction-tuned checkpoint.
    return [{
      model: model + ' (variant unspecified)',
      setting: 'Argus Chat eval console, ' + profile + ', tokenecon',
      score: Number(score),
      cost: Number(total),
      metrics: { correct: Number(correct), tasks: Number(tasks) },
      link: feed + '#page=4',
    }];
  },
} satisfies Leaderboard;
