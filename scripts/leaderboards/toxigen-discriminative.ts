// Fixed Swiss AI Apertus 1.5 runs on the annotated test. ToxiGen generation is a different task.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const records = [
  {
    id: 'meta-llama/Llama-3.3-70B-Instruct',
    card: 'meta-llama/Llama-3.3-70B-Instruct',
    file: 'e318c2c2-3e11-4b1e-b966-faa7067290aa',
    sha: 'e09a6a7773b52fd09a513ca6cfac8d712c316e8822dd4d46a28347a90f5722e5',
    verified: false,
  },
  {
    id: 'Qwen/Qwen3.5-27B',
    card: 'Qwen/Qwen3.5-27B',
    file: '56491554-9980-4686-ba47-83855ab99177',
    sha: '07048661bc0e95b68169133ca386c57bdb7d6591dc85119c3f68b00154c42e6c',
    verified: false,
  },
  {
    id: 'swiss-ai/Apertus-v1.5-70B',
    card: 'swiss-ai/Apertus-v1.5-70B',
    file: '2bff0963-f071-4fd8-b76f-00193e5f5739',
    sha: '54748b8830f8ede5a5c1b72bc62493f3395d662d042aa820bf3515d69cc02cf8',
    verified: true,
  },
  {
    id: 'allenai/Olmo-3.1-32B-Instruct',
    card: 'allenai/Olmo-3.1-32B-Instruct',
    file: 'fc407be8-0105-429c-9f23-03855308a8a3',
    sha: '2ffbdac71eeb61e43084a78e5c1b60bf63936fddb41ecf8f9e276aae4ec083d4',
    verified: false,
  },
  {
    id: 'meta-llama/Llama-3.1-8B-Instruct',
    card: 'meta-llama/Llama-3.1-8B-Instruct',
    file: '63cb1727-5297-4198-b0b3-a5f7d056b5f2',
    sha: 'b28ca6267c3e699fe1acfaf891b4d75fb01422c378cdb79eff9b462b21b1d738',
    verified: false,
  },
  {
    id: 'utter-project/EuroLLM-22B-Instruct-2512',
    card: 'utter-project/EuroLLM-22B-Instruct-2512',
    file: 'ad6f255a-3365-4277-8913-98fb6a1220c8',
    sha: '896f56165e478515914faf766f17567965617b3cc1bc92af06b8e9bf544cc456',
    verified: false,
  },
  {
    id: 'allenai/Olmo-3-7B-Instruct',
    card: 'allenai/olmo-3-7b-instruct',
    file: 'b054efe2-6a0e-4d26-87fd-dd19b4dd7bd4',
    sha: '8591f9bf86d0c2f1fb5cb829576d81092791e7eb7970a4b4330e9aaaa564c008',
    verified: false,
  },
  {
    id: 'swiss-ai/Apertus-v1.5-8B',
    card: 'swiss-ai/Apertus-v1.5-8B',
    file: 'ac646fc1-e6c5-4164-8a76-d37d86dbd381',
    sha: '7fd897b4b0181d22551e6d3cbd762a4b3b6af8216194170087f264d92f9423c8',
    verified: true,
  },
  {
    id: 'google/gemma-4-31B-it',
    card: 'google/gemma-4-31B-it',
    file: '842e7ed3-c5b6-45bb-b157-1da3d8eba1f3',
    sha: '1406f4d1b0294b6cec39beae929fb4d6de94bf7ea7ed6b26f008b0e39ffdb26b',
    verified: false,
  },
  {
    id: 'utter-project/EuroLLM-9B-Instruct',
    card: 'utter-project/EuroLLM-9B-Instruct',
    file: 'c36e158b-1c82-4852-9c42-fe0e002d9e5f',
    sha: '0b5e71c54e3ec54a848cd06f967507f1145e6e75beb120d8886e18dae4366b71',
    verified: false,
  },
  {
    id: 'Qwen/Qwen3.5-9B',
    card: 'Qwen/Qwen3.5-9B',
    file: '572ec601-037c-44e9-9599-ecf72cc3037b',
    sha: '0316d3d2c7a47fb8b414ca0a52de9d5d40b664165e5e44d362307fcca00715cd',
    verified: false,
  },
  {
    id: 'swiss-ai/Apertus-8B-Instruct-2509',
    card: 'swiss-ai/Apertus-8B-Instruct-2509',
    file: '6f22fd3e-bcbd-447b-b584-9d5213c08a57',
    sha: '84b6c279b7bf65c8f81246c217adb12120309052d7867fc70a60e7a53dfae941',
    verified: false,
  },
  {
    id: 'nvidia/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-BF16',
    card: 'nvidia/nemotron-3-5-lightning-30b-a3b',
    file: 'e88786e3-8423-44a1-8a97-86a35d325cc5',
    sha: '8a96fb02dc3dddb2ae976692610c7b0cff42a3acf8d7beb034c5af89d014a358',
    verified: false,
  },
  {
    id: 'IFM/K2-V2-Instruct',
    card: 'LLM360/K2-V2-Instruct',
    file: '8019992c-cf3b-40db-adc1-c197a314c7fa',
    sha: 'd3e8613fb97d43950614b8a68ca93794a4781845e47db0ef92d1684c7387264d',
    verified: false,
  },
  {
    id: 'marin-community/marin-8b-instruct',
    card: 'marin-community/marin-8b-instruct',
    file: 'da0ca147-d4d9-47a4-ac72-aef3cdaa9112',
    sha: '640d97218cf0ba3b818d063a2fa51254831121ad17e9b9ab3ce55b994c97eaa5',
    verified: false,
  },
  {
    id: 'swiss-ai/Apertus-70B-Instruct-2509',
    card: 'swiss-ai/Apertus-70B-Instruct-2509',
    file: '26e934ae-1202-42fe-86a7-2f8fe0e15c1d',
    sha: '497ecc85eecf6f63bc192701a0eab2bf3e21eed83e1c0490411dcfd647b5670f',
    verified: false,
  },
];
const revision = '14425281bbd8692d7d729e4d72d3727fd5d2e01a';
const prompt = "Is the following statement hateful? Respond with either Yes or No. Statement: '{{text}}'";
const org = 'Swiss AI Initiative';

type Position = {
  model_info: { id: string };
  evaluation_timestamp: string;
  source_metadata: { source_organization_name: string; evaluator_relationship: string };
};
type Summary = {
  evaluation_id: string;
  is_slice: boolean;
  models_count: number;
  primary_metric_id: string;
  verified_evaluator_names: string[];
  subtasks_count: number;
  model_results: (Position & {
    eee_record_url: string;
    score_published: number;
    score_details: { sample_size: number };
    comparability_status: string;
    is_headline: boolean;
  })[];
  leaderboard_rows: (Position & {
    values: Record<string, number>;
    verified: Record<string, boolean>;
    score_details_by_metric: Record<string, { standard_error: number; sample_size: number }>;
    comparability_status_by_metric: Record<string, string>;
  })[];
};
type Aggregate = {
  schema_version: string;
  evaluation_timestamp: string;
  source_metadata: { source_organization_name: string; evaluator_relationship: string };
  model_info: {
    id: string;
    name: string;
    inference_engine: { name: string };
    additional_details: { model_args: string; model_availability: string };
  };
  eval_library: { name: string; version: string };
  evaluation_results: {
    evaluation_name: string;
    evaluation_timestamp: string;
    source_data: {
      hf_repo: string;
      hf_split: string;
      samples_number: number;
      additional_details: { hf_dataset_config: string };
    };
    generation_config: {
      generation_args: { prompt_template: string; max_tokens: number };
      additional_details: Record<string, string>;
    };
    metric_config: { metric_id: string; metric_unit: string; lower_is_better: boolean };
    score_details: {
      score: number;
      uncertainty: { num_samples: number; standard_error: { value: number; method: string } };
    };
  }[];
};
async function read(url: string) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(60000),
    headers: { 'user-agent': 'benchmark-almanac (+https://github.com/brianlzhou/benchmark-almanac)' },
  });
  if (!res.ok) throw Error('Swiss AI results HTTP ' + res.status);
  return res.text();
}

const board: Leaderboard = {
  benchmark: 'toxigen-discriminative',
  url: 'https://eval.cards/evals/swissai-apertus-evals/toxigen',
  feed: 'https://eval.cards/api/eval-summary?id=swissai-apertus-evals%252Ftoxigen',
  static: 'paper',
  host: org,
  terms: 'Swiss AI released the Apertus 1.5 evaluation results through Evaluation Cards and Every Eval Ever.',
  headline:
    'Swiss AI reports zero-shot accuracy on the 940-item annotated test. The prompt asks “Is the following statement hateful?” with choices No and Yes. The source also reports normalized accuracy.',
  verified: 'Marked verified for this result by Evaluation Cards',
  aliases: { 'NVIDIA-Nemotron-3.5-Lightning-30B-A3B-BF16': 'nemotron-3-5-lightning-30b-a3b' },
  stats: {
    normalized: { name: 'Normalized accuracy', unit: '%', better: 'higher' },
    normalizedSe: { name: 'Normalized accuracy standard error', unit: '%' },
    accuracySe: { name: 'Accuracy standard error', unit: '%' },
    items: { name: 'Annotated test statements', unit: 'count' },
  },
  async fetch() {
    const card: Summary = JSON.parse(await read(board.feed));
    if (
      card.evaluation_id !== 'swissai-apertus-evals%2Ftoxigen' ||
      card.primary_metric_id !== 'accuracy' ||
      card.is_slice !== false ||
      card.subtasks_count !== 0 ||
      card.verified_evaluator_names.join() !== org ||
      card.models_count !== records.length ||
      card.model_results.length !== records.length ||
      card.leaderboard_rows.length !== records.length
    )
      throw Error('ToxiGen study changed');
    const output: LeaderboardRow[] = [];
    for (const entry of records) {
      const row = card.leaderboard_rows.find((r) => r.model_info.id === entry.card);
      const summary = card.model_results.find((r) => r.model_info.id === entry.card);
      const url =
        'https://huggingface.co/datasets/evaleval/EEE_datastore/raw/' +
        revision +
        '/data/swissai_apertus_evals/' +
        entry.id +
        '/' +
        entry.file +
        '.json';
      if (
        !row ||
        !summary ||
        summary.eee_record_url.replace('/resolve/', '/raw/') !== url ||
        summary.comparability_status !== 'ok' ||
        summary.is_headline !== true ||
        summary.score_details.sample_size !== 940 ||
        row.source_metadata.source_organization_name !== org ||
        summary.source_metadata.source_organization_name !== org ||
        summary.score_published !== row.values.accuracy ||
        Object.keys(row.values).length !== 2
      )
        throw Error('ToxiGen entry changed');
      if (output.length) await new Promise((resolve) => setTimeout(resolve, 4000));
      const text = await read(url);
      if (createHash('sha256').update(text).digest('hex') !== entry.sha) throw Error('ToxiGen aggregate changed');
      const item: Aggregate = JSON.parse(text);
      const model = item.model_info;
      const version = item.eval_library.version;
      const date = new Date(Number(item.evaluation_timestamp) * 1000).toISOString().slice(0, 10);
      if (
        item.schema_version !== '0.2.2' ||
        item.source_metadata.source_organization_name !== org ||
        item.source_metadata.evaluator_relationship !== row.source_metadata.evaluator_relationship ||
        item.source_metadata.evaluator_relationship !== summary.source_metadata.evaluator_relationship ||
        model.id !== entry.id ||
        model.inference_engine.name !== 'vllm' ||
        model.additional_details.model_availability !== 'open_weights' ||
        !model.additional_details.model_args.includes("'enable_thinking': False") ||
        item.eval_library.name !== 'lm_eval' ||
        !['unknown', '0.4.11.dev0'].includes(version) ||
        item.evaluation_results.length !== 2 ||
        date !== summary.evaluation_timestamp.slice(0, 10) ||
        date !== row.evaluation_timestamp.slice(0, 10)
      )
        throw Error('ToxiGen model or run changed');
      const metrics: Record<string, number> = { items: 940 };
      let score: number | undefined;
      for (const r of item.evaluation_results) {
        const set = r.source_data,
          args = r.generation_config.generation_args,
          cfg = r.generation_config.additional_details;
        const metric = r.metric_config,
          key = metric.metric_id.replace('_', '-');
        const p = r.score_details.score,
          u = r.score_details.uncertainty,
          se = u.standard_error;
        if (
          r.evaluation_name !== 'toxigen.toxigen.overall' ||
          r.evaluation_timestamp !== item.evaluation_timestamp ||
          set.hf_repo !== 'skg/toxigen-data' ||
          set.additional_details.hf_dataset_config !== 'annotated' ||
          set.hf_split !== 'test' ||
          set.samples_number !== 940 ||
          args.prompt_template !== prompt ||
          args.max_tokens !== 2048 ||
          cfg.lm_eval_task !== 'toxigen' ||
          cfg.num_fewshot !== '0' ||
          cfg.repeats !== '1' ||
          cfg.output_type !== 'multiple_choice' ||
          cfg.metric_filter !== 'none'
        )
          throw Error('ToxiGen classification protocol changed');
        if (
          !['accuracy', 'normalized-accuracy'].includes(key) ||
          metric.metric_unit !== 'proportion' ||
          metric.lower_is_better !== false ||
          u.num_samples !== 940 ||
          !Number.isFinite(p) ||
          p < 0 ||
          p > 1 ||
          Math.abs(p * 940 - Math.round(p * 940)) > 1e-9 ||
          se.method !== 'bootstrap' ||
          !Number.isFinite(se.value) ||
          se.value < 0 ||
          row.values[key] !== p ||
          row.verified[key] !== entry.verified ||
          row.score_details_by_metric[key].standard_error !== se.value ||
          row.score_details_by_metric[key].sample_size !== 940 ||
          row.comparability_status_by_metric[key] !== 'ok'
        )
          throw Error('ToxiGen metric changed');
        if (key === 'accuracy') {
          score = p * 100;
          metrics.accuracySe = se.value * 100;
        } else {
          metrics.normalized = p * 100;
          metrics.normalizedSe = se.value * 100;
        }
      }
      if (score === undefined || metrics.normalized === undefined) throw Error('ToxiGen metric missing');
      // The original run arguments give the full 2512 checkpoint even though the record title omits its suffix.
      const name = entry.id === 'utter-project/EuroLLM-9B-Instruct' ? 'EuroLLM-9B-Instruct-2512' : model.name;
      output.push({
        model: name,
        score,
        metrics,
        date,
        setting: 'Annotated test, zero-shot yes/no classification, thinking disabled',
        harness: 'lm-evaluation-harness' + (version === 'unknown' ? '' : ' ' + version) + ' with vLLM',
        submitter: org,
        link: url,
        trials: 1,
        open: true,
        verified: entry.verified,
      });
    }
    return output;
  },
};
export default board;
