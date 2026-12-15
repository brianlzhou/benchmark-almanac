// The second result column in Table 1 belongs to NeuBAROCO. Section 4.1
// identifies the Instruct4 model as llm-jp-3.1 even though Table 1 uses 3.
// The GPT-4o retry rates refer only to 100 previously missed cases.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';
const feed = 'https://aclanthology.org/2026.lrec-1.173.pdf';
const methods: [string, string, string?][] = [
  ['GPT-5-mini (medium reasoning effort)', 'GPT-5 mini', 'Medium reasoning effort'],
  ['GPT-5-nano (medium reasoning effort)', 'GPT-5 nano', 'Medium reasoning effort'],
  ['gpt-oss-20b', 'gpt-oss-20b'],
  ['GPT-4o', 'GPT-4o'],
  ['GPT-5-nano (minimum reasoning effort)', 'GPT-5 nano', 'Minimum reasoning effort'],
  ['GPT-4-turbo', 'GPT-4-turbo'],
  ['Qwen3-32B (w/o thinking)', 'Qwen3-32B', 'Without thinking'],
  ['Qwen3-32B (w/ thinking)', 'Qwen3-32B', 'With thinking'],
  ['llm-jp-3-13b-instruct4', 'llm-jp-3.1-13b-instruct4'],
  ['stockmark-13b', 'stockmark-13b'],
  ['llm-jp-3-13b', 'llm-jp-3-13b'],
  ['llm-jp-3-13b-instruct3', 'llm-jp-3-13b-instruct3'],
  ['Claude-3-sonnet-20240229 (deprecated)', 'Claude-3-sonnet-20240229'],
  ['Claude-3-opus-20240229 (deprecated)', 'Claude-3-opus-20240229'],
];
const prompts = {
  casual: 'Casual',
  basic: 'Basic',
  polite: 'Polite',
  logic: 'Focus on logic',
  cot: 'Chain of thought',
};
export function bisRows(pdf: string): LeaderboardRow[] {
  const lines = pdf.split(/\r?\n/).map((s) => s.trim().replace(/\s+/g, ' '));
  const a = lines.indexOf('Model BIS Reasoning 1.0 NeuBAROCO');
  const b = lines.findIndex((line) => line.startsWith('Table 1: Accuracy of models on the BIS Reasoning 1.0 dataset'));
  const data = lines.slice(a + 1, b).filter(Boolean);
  if (a < 0 || b < 0 || data.length !== methods.length || !pdf.includes('llm-jp-3.1-13b-instruct4'))
    throw Error('Missing BIS comparison');
  const retries = [
    /covery rates \(3% and 5%, respectively\)/,
    /improvement \(65%\)/,
    /GPT-4o’s accuracy \(76%\)/,
    /\(87%\) among the previously failed samples/,
  ];
  if (!pdf.includes('100 cases where GPT-4o initially') || retries.some((re) => !re.test(pdf)))
    throw Error('Changed BIS error analysis');
  return methods.map(([source, model, setting], i) => {
    const m = data[i].match(/^(.+) (\d+\.\d{2}) (\d+\.\d{2})$/);
    if (!m || m[1] !== source || Number(m[2]) > 100 || Number(m[3]) > 100) throw Error('Invalid BIS comparison');
    return {
      model: guardAmbiguousModel(model),
      score: Number(m[2]),
      ...(setting ? { setting } : {}),
      ...(source === 'GPT-4o' ? { metrics: { casual: 3, basic: 5, polite: 65, logic: 76, cot: 87 } } : {}),
    };
  });
}
const board: Leaderboard = {
  benchmark: 'bis-reasoning',
  url: 'https://aclanthology.org/2026.lrec-1.173/',
  feed,
  static: 'paper',
  terms: 'Nguyen et al. report Table 1 and the GPT-4o follow-up in Section 4.3 of their LREC 2026 paper.',
  headline:
    'The basic Japanese prompt tests all 5,000 syllogisms. Every conclusion is valid, so answering yes each time scores 100%.',
  stats: Object.fromEntries(
    Object.entries(prompts).map(([key, name]) => [
      key,
      {
        name: 'Retry · ' + name,
        unit: '%',
        better: 'higher' as const,
        note: 'The authors retried 100 examples GPT-4o originally answered incorrectly.',
      },
    ]),
  ),
  async fetch() {
    return bisRows(await pdfText(feed));
  },
};
export default board;
