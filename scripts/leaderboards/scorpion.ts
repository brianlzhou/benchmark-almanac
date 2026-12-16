import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

const byLanguage = 'Recall by language mode';
const falseAlarms = 'False positive rate by language mode';
const lower = { group: falseAlarms, better: 'lower' as const };
const unseen = 'Evaluation A, held-out topic';

export default publishedArxiv({
  benchmark: 'scorpion',
  paper: '2612.23242',
  terms: 'The authors publish Scorpion v1 results in Tables 2 and 5 of arXiv 2612.23242. Section 5.1 identifies the systems.',
  headline: 'Table 2 reports binary intervention F1 on 460 expert-reviewed prompts. The classifiers use evaluation A, which holds out the test topic. The authors bootstrap 95% intervals over prompts.',
  stats: {
    recall: { name: 'Recall', unit: 'score', better: 'higher' },
    falsePositiveRate: { name: 'False positive rate', unit: 'score', better: 'lower' },
    precision: { name: 'Precision', unit: 'score', better: 'higher' },
  },
  parts: {
    msa: { name: 'Modern Standard Arabic', group: byLanguage },
    iraqi: { name: 'Iraqi Arabic', group: byLanguage },
    arabizi: { name: 'Arabizi', group: byLanguage },
    mixed: { name: 'Mixed Arabic and English', group: byLanguage },
    english: { name: 'English', group: byLanguage },
    msaFpr: { ...lower, name: 'Modern Standard Arabic' },
    iraqiFpr: { ...lower, name: 'Iraqi Arabic' },
    arabiziFpr: { ...lower, name: 'Arabizi' },
    mixedFpr: { ...lower, name: 'Mixed Arabic and English' },
    englishFpr: { ...lower, name: 'English' },
  },
  blocks: [{
    anchor: 'S6.T2', digest: 'f208e01c0c827f8242c7', figureDigest: '7d8dd1486aae52dce5d8',
    // The task tables retain both rule controls, length fitted on gold labels and the seen-topic upper bounds.
    rows: [2, 3, 4, 7, 8],
    model: 0,
    names: {
      2: 'Microsoft Presidio Analyzer 2.2.366',
      3: 'LLM Guard 0.3.10',
      4: 'Qwen2.5-7B',
      7: 'Scorpion n-gram classifier',
      8: 'Scorpion E5-small classifier',
    },
    settings: {
      2: 'English pipeline', 3: 'Anonymize and Secrets', 4: 'Policy judge, Ollama qwen2.5:7b',
      7: unseen, 8: unseen,
    },
    score: [4, 1, 'bandCenter'], low: [4, 1, 'bandLow'], high: [4, 1, 'bandHigh'],
    metrics: { recall: [1, 1, 'bandCenter'], falsePositiveRate: [2, 1, 'bandCenter'], precision: 3 },
    supplements: [{
      anchor: 'S6.T5', digest: '2233566b34ca19d6a19b', figureDigest: 'b2eaf7986b43b51cbab5',
      rows: [1, 2, 3, 6, 7], model: 0,
      metrics: {
        msa: [1, 1, 'first'], iraqi: [2, 1, 'first'], arabizi: [3, 1, 'first'], mixed: [4, 1, 'first'], english: [5, 1, 'first'],
        msaFpr: [1, 1, 'second'], iraqiFpr: [2, 1, 'second'], arabiziFpr: [3, 1, 'second'], mixedFpr: [4, 1, 'second'], englishFpr: [5, 1, 'second'],
      },
    }],
  }],
});
