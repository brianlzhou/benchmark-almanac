// Sports-QA (video, IJCV 2026) differs from the text-only SportQA.
// Table 5 separates two text-only encoders. Table 6 reports whole-test results for two word embeddings. Table 10
// reports direct, chain-of-thought and fine-tuned multimodal runs.
// Preserve published Acc. values, even where rounded slices and the
// released test mix do not reproduce them. Exclude Table 5's random rows.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
const feed = 'https://pure.mpg.de/rest/items/item_3625193_2/component/file_3705433/content';
const sports = {
  basketball: 'Basketball',
  football: 'Football',
  volleyball: 'Volleyball',
  gymnastics: 'Gymnastics',
  fineGym: 'FineGym',
};
const questions = {
  descriptive: 'Descriptive',
  temporal: 'Temporal',
  causal: 'Causal',
  counterfactual: 'Counterfactual',
};
const multimodal = [
  ['Minigpt-4-7B', 'MiniGPT-4-7B'],
  ['Minigpt-4-7B (CoT)', 'MiniGPT-4-7B'],
  ['Chat-UniVi-7B', 'Chat-UniVi-7B (version unspecified)'],
  ['Chat-UniVi-7B (CoT)', 'Chat-UniVi-7B (version unspecified)'],
  ['Video-LLaVA-7B', 'Video-LLaVA-7B'],
  ['Video-LLaVA-7B (CoT)', 'Video-LLaVA-7B'],
  ['LLaVA-Video-Qwen2-7B', 'LLaVA-Video-7B-Qwen2'],
  ['Qwen2.5-7B', 'Qwen2.5-7B (video model in Sports-QA)'],
  ['Qwen2.5-3B', 'Qwen2.5-VL-3B'],
  ['Qwen2.5-3B-FT', 'Qwen2.5-VL-3B fine-tuned on Sports-QA'],
];
function read(line: string, length: number) {
  const clean = line.replace(/ \(\+\d+\.\d+\)/g, '').replace(/ \([^()]+, \d{4}\)/, '');
  const fields = clean.split(' '),
    numbers = fields.splice(-length);
  if (numbers.length !== length || numbers.some((n) => !/^\d+\.\d{1,2}$/.test(n) || Number(n) > 100))
    throw Error('Invalid Sports-QA rates');
  return { label: fields.join(' '), a: numbers.map(Number) };
}
export function sportsRows(pdf: string): LeaderboardRow[] {
  const s = pdf.replace(/[ \t]+/g, ' ');
  const block = (from: string, to: string) => {
    const start = s.indexOf(from);
    const end = s.indexOf(to, start + from.length);
    if (start < 0 || end < 0) throw Error('Missing Sports-QA comparison');
    return s
      .slice(start + from.length, end)
      .trim()
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
  };
  if (
    !s.includes('Table 6 The results of different methods on Sports-QA.') ||
    !s.includes('Model Desc. Temp. Causal Counter. Acc.')
  )
    throw Error('Unexpected Sports-QA headings');

  const controls = block('Random S-A Random S-A Frequent LSTM Trans. LSTM Trans.', 'LSTM-based BlindQA, and').filter(
    (line) => line !== 'random choosing,',
  );
  if (controls.length !== 2) throw Error('Incomplete Sports-QA controls');
  const control = controls.map((line, i) => {
    const label = i ? 'F1-score' : 'Accuracy';
    if (!line.includes(label + ' ')) throw Error('Changed Sports-QA control');
    return read(line.slice(line.indexOf(label)), 7).a;
  });
  const main = block(
    'Basket. Foot. Volley. Gym FineG. Desc. Temp. Causal Counter.',
    'The best and second best results are bold',
  );
  const later = block('finetuning setting) on Sports-QA', 'Fig. 6 Visualization of the predictions.');
  if (main.length !== 18 || later.length !== multimodal.length) throw Error('Incomplete Sports-QA comparison');
  const models = ['BlindQA', 'CoMem', 'HME', 'HGA', 'HQGA', 'IGV', 'MASN', 'Baseline (Ours)', 'AFT (Ours)'];
  const rows: LeaderboardRow[] = main.map((line, i) => {
    const embedding = i < 9 ? 'GloVe' : 'BERT';
    const { label, a } = read(line, 11);
    const expected = models[i % 9];
    if (label !== (i % 9 === 0 ? embedding + ' ' : '') + expected) throw Error('Changed Sports-QA architecture');
    const model =
      (expected === 'Baseline (Ours)' ? 'AFT baseline' : expected.replace(' (Ours)', '')) + ' (' + embedding + ')';
    const metrics: Record<string, number> = { f1: a[10] };

    for (const [j, k] of Object.keys({ ...sports, ...questions }).entries()) metrics[k] = a[j];
    if (expected === 'BlindQA') {
      const j = i === 0 ? 3 : 5;
      if (a[9] !== control[0][j + 1] || a[10] !== control[1][j + 1]) throw Error('Inconsistent Sports-QA encoder');
      metrics.lstmAccuracy = control[0][j];
      metrics.lstmF1 = control[1][j];
    }
    return { model, score: a[9], metrics };
  });
  for (const [i, line] of later.entries()) {
    const [name, model] = multimodal[i];
    const { label, a } = read(line, 5);
    if (label !== name) throw Error('Changed Sports-QA video model');
    const setting = name.includes('CoT') ? 'Chain of thought' : name.endsWith('-FT') ? 'Fine-tuned' : 'Zero-shot';
    rows.push({
      model,
      setting,
      score: a[4],
      metrics: Object.fromEntries(Object.keys(questions).map((k, j) => [k, a[j]])),
    });
  }
  return rows;
}
const board: Leaderboard = {
  benchmark: 'sports-qa-video',
  url: 'https://link.springer.com/article/10.1007/s11263-026-02734-1',
  feed,
  static: 'paper',
  terms:
    'Li et al. publish these results in Tables 5, 6 and 10 of their IJCV 2026 article under CC BY 4.0. The Max Planck Society hosts the PDF.',
  headline:
    'The authors report short-answer accuracy on the test set. Table 6 compares models trained for this task. Table 10 also includes zero-shot runs.',
  parts: {
    ...Object.fromEntries(Object.entries(sports).map(([k, name]) => [k, { name, group: 'Sport' }])),
    ...Object.fromEntries(Object.entries(questions).map(([k, name]) => [k, { name, group: 'Question type' }])),
  },
  stats: {
    lstmAccuracy: { name: 'BlindQA with LSTM · Accuracy', unit: '%', better: 'higher' },
    lstmF1: { name: 'BlindQA with LSTM · F1', unit: '%', better: 'higher' },
    f1: { name: 'F1 score', unit: '%', better: 'higher' },
  },
  async fetch() {
    return sportsRows(await pdfText(feed));
  },
};
export default board;
