// Deutsche Telekom's Results table links the raw LightEval summaries and the notebook.
// L118–126 calls for rerunning evaluations from before the April 23 prompt correction.
// All 15 runs below are from April 29–May 5. Do not use the superseded old-eval.md results.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const dataset = 'https://huggingface.co/datasets/deutsche-telekom/Ger-RAG-eval';
const feed = dataset + '/raw/main/README.md';
const repo = 'https://raw.githubusercontent.com/telekom/llm_evaluation_results/HEAD/german_rag_eval/';
const tasks = ['choose_context_by_question', 'choose_question_by_context', 'context_question_match', 'question_answer_match'];
const label = (key: string) => key[0].toUpperCase() + key.slice(1).replaceAll('_', ' ');

// Exact publication filenames in the repository linked by the card, indexed by checkpoint.
const runs: Record<string, string> = {
  'DiscoResearch/DiscoLM_German_7b_v1': '2024-04-30T09-08-58.429639',
  'VAGOsolutions/Llama-3-SauerkrautLM-70b-Instruct': '2024-04-29T21-10-58.920880',
  'VAGOsolutions/Llama-3-SauerkrautLM-8b-Instruct': '2024-04-29T18-20-37.296310',
  'DiscoResearch/Llama3_DiscoLM_German_8b_v0.1_experimental': '2024-04-29T23-58-35.500055',
  'meta-llama/Meta-Llama-3-70B-Instruct': '2024-04-30T00-32-00.852090',
  'meta-llama/Meta-Llama-3-8B-Instruct': '2024-04-29T18-01-18.774342',
  'mistralai/Mixtral-8x22B-Instruct-v0.1': '2024-05-05T17-52-12.881076',
  'mistralai/Mixtral-8x7B-Instruct-v0.1': '2024-04-30T01-58-52.382380',
  'microsoft/Phi-3-mini-4k-instruct': '2024-04-30T13-47-42.594736',
  'VAGOsolutions/SauerkrautLM-Mixtral-8x7B-Instruct': '2024-04-29T22-34-40.322482',
  'LeoLM/leo-mistral-hessianai-7b-chat': '2024-04-29T18-31-11.513608',
  'occiglot/occiglot-7b-de-en': '2024-05-02T10-25-46.268725',
  'occiglot/occiglot-7b-de-en-instruct': '2024-05-02T07-55-15.450009',
  'occiglot/occiglot-7b-eu5': '2024-05-02T11-47-29.002405',
  'occiglot/occiglot-7b-eu5-instruct': '2024-05-02T09-39-39.408404',
};
interface Summary {
  config_general: {
    model_name: string; model_dtype: string; model_size: string; override_batch_size: number;
    total_evaluation_time_secondes: string; max_samples: number | null;
  };
  results: Record<string, { acc: number; acc_stderr: number }>;
  summary_general: { truncated: number; non_truncated: number };
  summary_tasks: Record<string, { non_truncated: number; effective_few_shots: number }>;
}
function rate(n: number) {
  if (typeof n !== 'number' || !(n >= 0 && n <= 1)) throw new Error('Invalid Ger-RAG-eval rate');
  return Number((n * 100).toPrecision(15));
}

const board: Leaderboard = {
  benchmark: 'ger-rag-eval', url: dataset + '#results', feed,
  terms: 'Deutsche Telekom publishes the Ger-RAG-eval results on Hugging Face and the LightEval runs on GitHub.',
  parts: Object.fromEntries(tasks.map(key => [key, { name: label(key), unit: '%' }])),
  stats: {
    stderr: { name: 'Overall standard error', unit: '%' },
    ...Object.fromEntries(tasks.map(key => [key + '_stderr', { name: label(key) + ' standard error', unit: '%' }])),
    evaluationTime: { name: 'Total evaluation time', unit: 'seconds', note: 'Elapsed time on the reported machine for all four tasks.' },
    modelSize: { name: 'Model size', unit: 'gb' },
  },
  aliases: {
    'meta-llama/Meta-Llama-3-70B-Instruct': 'llama-3-70b',
    'meta-llama/Meta-Llama-3-8B-Instruct': 'llama-3-8b',
    'microsoft/Phi-3-mini-4k-instruct': 'phi-3-mini-3-8b',
    'mistralai/Mixtral-8x7B-Instruct-v0.1': 'mixtral-8x7b-instruct-v0-1',
  },
  async fetch() {
    const md = await fetchText(feed);
    const fields = ['model name', ...tasks.map(t => t.replaceAll('_', ' ') + ' acc'), 'all acc', 'all acc stderr'];
    const tables = markdownTables(md).filter(([head]) => head.join('|') === fields.join('|'));
    if (tables.length !== 1 || !md.includes('--use_chat_template --override_batch_size 1')) {
      throw new Error('Ger-RAG-eval results or prompt settings changed');
    }
    const entries: LeaderboardRow[] = [];
    for (const row of tables[0].slice(1)) {
      const model = row[0];
      const stamp = runs[model];
      if (row.length !== fields.length || !stamp || row.slice(1).some(s => !/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(s))) {
        throw new Error(`Unreviewed or incomplete Ger-RAG-eval result: ${model}`);
      }
      const checkpoint = model.split('/')[1];
      const link = `${repo}${checkpoint}/results_${stamp}.json`;
      if (entries.length) await new Promise(resolve => setTimeout(resolve, 1050));
      const report = await fetchJson<Summary>(link);
      const { config_general: config, results, summary_general: counts } = report;
      // The maker's notebook maps this one Azure-local name to the corresponding Mistral checkpoint.
      const local = model === 'mistralai/Mixtral-8x22B-Instruct-v0.1' && config.model_name.endsWith('_base_models_' + checkpoint);
      if ((config.model_name !== model && !local) || config.override_batch_size !== 1 || config.max_samples !== null ||
          counts.non_truncated !== 4000 || counts.truncated !== 0 || !/^torch\.(?:float32|bfloat16|float16)$/.test(config.model_dtype) ||
          !/^\d+(?:\.\d+)? GB$/.test(config.model_size) || !(Number(config.total_evaluation_time_secondes) > 0)) {
        throw new Error(`Unexpected LightEval configuration: ${model}`);
      }
      const all = results.all;
      const score = rate(Number(row[5]));
      if (Math.abs(score - rate(all.acc)) > 1e-10 || Math.abs(Number(row[6]) - all.acc_stderr) > 5e-8) {
        throw new Error(`Ger-RAG-eval all-task scores disagree: ${model}`);
      }
      const metrics: Record<string, number> = {
        stderr: rate(all.acc_stderr), modelSize: parseFloat(config.model_size),
        evaluationTime: Number(config.total_evaluation_time_secondes),
      };
      tasks.forEach((task, i) => {
        const key = `community|german_rag_eval:${task}|0`;
        const summary = report.summary_tasks[key];
        if (summary.non_truncated !== 1000 || summary.effective_few_shots !== 0 || results[key].acc !== Number(row[i + 1])) {
          throw new Error(`Ger-RAG-eval task mismatch: ${task}`);
        }
        metrics[task] = rate(results[key].acc);
        metrics[task + '_stderr'] = rate(results[key].acc_stderr);
      });
      const setting = `LightEval, zero-shot, chat template, batch 1, ${config.model_dtype.slice(6)}`;
      entries.push({ model, score, setting, date: stamp.slice(0, 10), link, metrics });
    }
    return checked(entries, 15);
  },
};

export default board;
