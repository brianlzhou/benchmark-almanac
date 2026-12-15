// The authors publish full-set CSVs for two editions. The second edition
// also has a separate 1,000-item run, which belongs only in the task tables.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const root = 'https://raw.githubusercontent.com/IAAR-Shanghai/UHGEval/main/docs/experiments/';
const november = root + '20231117/statistics/overalls.csv';
const august = root + '20240822/stats-full.csv';
const headers = [
  "LLM,DiscriminativeEvaluatorKeywordLevel: avg. accuracy,DiscriminativeEvaluatorKeywordLevel: avg. num_kws,DiscriminativeEvaluatorKeywordLevel: num,DiscriminativeEvaluatorSentenceLevel: avg. accuracy,DiscriminativeEvaluatorSentenceLevel: num,GenerativeEvaluator: avg. bleu-4,GenerativeEvaluator: avg. rouge-L,GenerativeEvaluator: avg. keywordsPrecision,GenerativeEvaluator: avg. bertScore,GenerativeEvaluator: avg. length,GenerativeEvaluator: num,SelectiveEvaluator: accuracy,SelectiveEvaluator: num",
  ",UHGDiscKeywordEvaluator_avg_accuracy,UHGDiscKeywordEvaluator_avg_num_kws,UHGDiscKeywordEvaluator_num,UHGDiscSentenceEvaluator_avg_accuracy,UHGDiscSentenceEvaluator_num,UHGGenerativeEvaluator_avg_bleu_4,UHGGenerativeEvaluator_avg_rouge_l,UHGGenerativeEvaluator_avg_kw_prec,UHGGenerativeEvaluator_avg_bert_score,UHGGenerativeEvaluator_avg_length,UHGGenerativeEvaluator_num,UHGSelectiveEvaluator_accuracy,UHGSelectiveEvaluator_num"
];
const labels = [
  [
    "Aquila_34B_Chat",
    "Baichuan2_13B_Chat",
    "Baichuan2_53B_Chat",
    "ChatGLM2_6B_Chat",
    "InternLM_20B_Chat",
    "Qwen_14B_Chat",
    "Xinyu_70B_Chat",
    "Xinyu_7B_Chat",
    "gpt-3.5-turbo",
    "gpt-4-0613",
    "gpt-4-1106-preview"
  ],
  [
    "Qwen/Qwen1.5-7B-Chat",
    "THUDM/glm-4-9b-chat",
    "meta-llama/Meta-Llama-3.1-8B-Instruct"
  ]
];
const metrics = ['keywordAccuracy', 'keywordCount', 'keywordN', 'sentenceAccuracy', 'sentenceN',
  'bleu4', 'rougeL', 'keywordPrecision', 'bertScore', 'meanLength', 'generationN', 'selectiveAccuracy', 'selectiveN'];

export function fullSetRows(data: string, edition: 0 | 1): LeaderboardRow[] {
  const [header, ...lines] = data.replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/);
  const expected = new Set(labels[edition]);
  if (header !== headers[edition] || lines.length !== expected.size) throw new Error('Unexpected UHGEval columns or run count');
  const setting = (edition ? 'August 2024' : 'November 2023') + ' full-dataset evaluation';
  return lines.map((line) => {
    const [label, ...cells] = line.split(',');
    if (!expected.delete(label) || cells.length !== metrics.length) throw new Error('Unknown, repeated or incomplete UHGEval row');
    const values = cells.map((s, i) => {
      const x = Number(s);
      if (!/^\d+(?:\.\d+)?(?:e[-+]?\d+)?$/i.test(s) || !Number.isFinite(x) || x < 0 ||
          (metrics[i].endsWith('N') ? !Number.isInteger(x) || x < 1 || x > 5141 : ![1, 9].includes(i) && x > 1))
        throw new Error('UHGEval value outside its scale: ' + metrics[i]);
      return x;
    });
    if (edition && (values[2] !== 5141 || values[10] !== 5141 || values[12] !== 5141))
      throw new Error('UHGEval full dataset expected');
    const model = label === 'gpt-3.5-turbo' ? label + ' (snapshot unspecified)' : label;
    return { model, setting, score: values[0],
      metrics: Object.fromEntries(metrics.map((key, i) => [key, values[i]])),
      link: edition ? august : november };
  });
}

const board: Leaderboard = {
  benchmark: 'uhgeval',
  static: 'paper',
  url: 'https://github.com/IAAR-Shanghai/UHGEval/blob/main/docs/experiments.md',
  feed: november,
  terms: 'The authors publish both full-set CSVs in the UHGEval repository. https://github.com/IAAR-Shanghai/UHGEval/blob/main/LICENSE',
  headline: 'The headline uses keyword discrimination accuracy on the full set, on a scale from 0 to 1. The two runs used different evaluator versions.',
  aliases: {
    'gpt-4-0613': 'gpt-4-jun-2023', 'gpt-4-1106-preview': 'gpt-4-turbo-nov-2023',
    'Qwen_14B_Chat': 'qwen-14b', 'Baichuan2_13B_Chat': 'baichuan2-13b-chat',
    'Qwen/Qwen1.5-7B-Chat': 'qwen1-5-7b-chat', 'THUDM/glm-4-9b-chat': 'glm-4-9b-chat',
    'meta-llama/Meta-Llama-3.1-8B-Instruct': 'llama-3-1-8b',
  },
  stats: {
    keywordAccuracy: { name: 'Keyword accuracy', unit: 'score', better: 'higher' },
    keywordCount: { name: 'Mean keywords', unit: 'count' },
    keywordN: { name: 'Valid keyword evaluations', unit: 'count' },
    sentenceAccuracy: { name: 'Sentence accuracy', unit: 'score', better: 'higher' },
    sentenceN: { name: 'Valid sentence evaluations', unit: 'count' },
    bleu4: { name: 'BLEU-4', unit: 'score', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    keywordPrecision: { name: 'Keyword precision', unit: 'score', better: 'higher' },
    bertScore: { name: 'BERTScore', unit: 'score', better: 'higher' },
    meanLength: { name: 'Mean continuation length', unit: 'count' },
    generationN: { name: 'Generated continuations', unit: 'count' },
    selectiveAccuracy: { name: 'Selection accuracy', unit: 'score', better: 'higher' },
    selectiveN: { name: 'Valid selection evaluations', unit: 'count' },
  },
  async fetch() {
    return [...fullSetRows(await fetchText(november), 0), ...fullSetRows(await fetchText(august), 1)];
  },
};
export default board;
