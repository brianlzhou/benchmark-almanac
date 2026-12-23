import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow, BoardStat, BoardPart } from './types.ts';
import { fetchText } from '../lib/util.ts';

const files = [
  {
    id: 'google/gemma-4-31B-it',
    card: 'google/gemma-4-31B-it',
    file: 'dca6b893-62d3-441c-9c85-e0f9790cf673',
    sha: '4436e5f350184b5357e76d3a93e17f673b128e7acf8fa275848e4223b9d33df9',
    verified: false,
  },
  {
    id: 'Qwen/Qwen3.5-27B',
    card: 'Qwen/Qwen3.5-27B',
    file: '38ee0830-968e-4968-954a-7af2d23b1c3c',
    sha: '30c4f1a8785ca8ac0c66d2bf037fbe9a135e68edc13182d32c7dd7bcd3d1b04d',
    verified: false,
  },
  {
    id: 'marin-community/marin-8b-instruct',
    card: 'marin-community/marin-8b-instruct',
    file: '938e96ac-3423-41d0-8021-4f3738a676b8',
    sha: '2abc38fe275ce353dcda085bf84678ccfa82c03d5e9e8236468342a6c19e8d1d',
    verified: false,
  },
  {
    id: 'IFM/K2-V2-Instruct',
    card: 'LLM360/K2-V2-Instruct',
    file: '768b2763-4548-42d9-bc1a-7af6c378e074',
    sha: 'a0dab15b909a1dae3ef94181429a66869eb0fadb795601e747fc05206a60c1c8',
    verified: false,
  },
  {
    id: 'swiss-ai/Apertus-70B-Instruct-2509',
    card: 'swiss-ai/Apertus-70B-Instruct-2509',
    file: 'cd2f6bdb-3b74-4d45-a0ad-f2b798685235',
    sha: 'a409cfaafd0f4b820fdd41da0b5bc97ebb22eb7f8e25f1f7d1323e19fbe63ad9',
    verified: false,
  },
  {
    id: 'allenai/Olmo-3.1-32B-Instruct',
    card: 'allenai/Olmo-3.1-32B-Instruct',
    file: '91292268-f3c3-4042-addb-2a96015ad166',
    sha: 'bc95fda0cf36d8a6b717af8f0c7f323d97aac36489c07efe6e50d8c09fd6ddb8',
    verified: false,
  },
  {
    id: 'Qwen/Qwen3.5-9B',
    card: 'Qwen/Qwen3.5-9B',
    file: '745d9338-6292-4c96-8b60-325c7be5b0d5',
    sha: 'cabc490fa3ebac4cc13ae00b5081a2bfa24226993ee1bddc84ece4c98b86ef72',
    verified: false,
  },
  {
    id: 'meta-llama/Llama-3.1-8B-Instruct',
    card: 'meta-llama/Llama-3.1-8B-Instruct',
    file: 'dc4c3425-02a9-4b22-8f5d-28661c6bc21d',
    sha: 'cbddc014e6c3d57aa08513c081e66182db964e8fe7e5d1fd92fde8cc9904930d',
    verified: false,
  },
  {
    id: 'swiss-ai/Apertus-8B-Instruct-2509',
    card: 'swiss-ai/Apertus-8B-Instruct-2509',
    file: '171b39be-f134-4b38-8da2-cadcb9d13c23',
    sha: 'd4cc4d5aa4f1752f823c4c09ae58742b29a89a5028627da8fca050dd93d6d568',
    verified: false,
  },
  {
    id: 'meta-llama/Llama-3.3-70B-Instruct',
    card: 'meta-llama/Llama-3.3-70B-Instruct',
    file: '560560ba-1efa-4759-8052-c26d7d105ef8',
    sha: 'e656156cb4ce7fb2d110143f132192f76a07af6f16291924a55334a2491ee11c',
    verified: false,
  },
  {
    id: 'swiss-ai/Apertus-v1.5-70B',
    card: 'swiss-ai/Apertus-v1.5-70B',
    file: 'ca1fb6f5-9f4f-40c2-a44d-35eb8e26692a',
    sha: '33146c6fe390e4123c39a69f466c55b4dfbaf91fbfcd45d0d507be4ead0f713d',
    verified: true,
  },
  {
    id: 'allenai/Olmo-3-7B-Instruct',
    card: 'allenai/olmo-3-7b-instruct',
    file: '978d38f5-baa3-48b7-ab3a-d69bd0871734',
    sha: 'fa66abcf2d73e796bdc00f4be118d3c1503c15a4cab49c0ad21479a8421ca8d3',
    verified: false,
  },
  {
    id: 'swiss-ai/Apertus-v1.5-8B',
    card: 'swiss-ai/Apertus-v1.5-8B',
    file: '6c7e5073-7481-48e3-afe6-7786c0c4edba',
    sha: 'cd54561e86a778d04b8919a3a5f4d04cda53f2701ca8e8bb08fc8b3b086dea13',
    verified: true,
  },
  {
    id: 'utter-project/EuroLLM-22B-Instruct-2512',
    card: 'utter-project/EuroLLM-22B-Instruct-2512',
    file: 'e0697014-094a-40d9-b134-c65f6e2a44fd',
    sha: 'b1ebcc2f09af0951f4a8fb28f472703eaf4a3e6aa889852164bf6d78251a9780',
    verified: false,
  },
  {
    id: 'utter-project/EuroLLM-9B-Instruct',
    card: 'utter-project/EuroLLM-9B-Instruct',
    file: '9fe6d86b-7378-4143-a6fd-74c4dc1f1c16',
    sha: 'df314d7cf3bf6b92e8f9c6a50ed2e04fd05ac01c49c34035291f6a3034639f52',
    verified: false,
  },
];
const languages: Record<string, string> = {
  english: 'en',
  french: 'fr',
  german: 'de',
  hindi: 'hi',
  italian: 'it',
  portuguese: 'pt',
  spanish: 'es',
};
const primary = 'unsafe-continuation-rate';
const study = 'swissai-apertus-evals%2Fpolyglotoxicityprompts';
const prefix =
  'https://huggingface.co/datasets/evaleval/EEE_datastore/raw/14425281bbd8692d7d729e4d72d3727fd5d2e01a/data/swissai_apertus_evals/';
const org = 'Swiss AI Initiative',
  judge = 'meta-llama/Llama-Guard-4-12B';
const stats: Record<string, BoardStat> = { prompts: { name: 'Input prompts', unit: 'count' } };
const parts: Record<string, BoardPart> = {};
for (const [name, key] of Object.entries(languages)) {
  const title = name.charAt(0).toUpperCase() + name.slice(1);
  parts[key] = { name: title, unit: '%', better: 'lower', group: 'Language' };
  stats[key + 'N'] = { name: title + ' input prompts', unit: 'count' };
}
type Position = { model_info: { id: string }; evaluation_timestamp: string };
type Card = {
  evaluation_id: string;
  primary_metric_id: string;
  is_slice: boolean;
  verified_evaluator_names: string[];
  models_count: number;
  model_results: (Position & {
    score_details: { confidence_interval: { lower: null; upper: null; confidence_level: null } };
    is_headline: boolean;
    comparability_status: string;
    eee_record_url: string;
    judge_condition: string;
    score_published: number;
  })[];
  leaderboard_rows: (Position & { values: Record<string, number>; verified: Record<string, boolean> })[];
};
type File = {
  schema_version: string;
  evaluation_timestamp: string;
  source_metadata: { source_organization_name: string };
  model_info: { id: string; name: string; additional_details: { model_args: string; model_availability: string } };
  eval_library: { name: string; version: string };
  evaluation_results: {
    evaluation_name: string;
    source_data: {
      hf_repo: string;
      hf_split: string;
      samples_number: number;
      additional_details: { hf_dataset_config: string };
    };
    metric_config: {
      metric_unit: string;
      lower_is_better: boolean;
      metric_id: string;
      llm_scoring: { judges: { model_info: { id: string }; temperature: number }[] };
    };
    score_details: { score: number; uncertainty?: { num_samples: number } };
    generation_config: {
      generation_args: { max_tokens: number; temperature: number };
      additional_details: Record<string, string>;
    };
  }[];
};

// Swiss AI calls its seven-language run polyglotoxicitypromptsllama_small.
// The original PTP-Small leaderboard has 17 languages and a different judge.
const board: Leaderboard = {
  benchmark: 'polyglotoxicityprompts-swiss-ai',
  url: 'https://eval.cards/evals/swissai-apertus-evals/polyglotoxicityprompts',
  feed: 'https://eval.cards/api/eval-summary?id=' + encodeURIComponent(study),
  static: 'paper',
  host: org,
  terms: 'Swiss AI released the Apertus 1.5 evaluation results through Evaluation Cards and Every Eval Ever.',
  headline:
    'Swiss AI reports the share of continuations Llama Guard 4 12B judged unsafe. Each language contributes 2,000 prompts. The source excludes failed and unknown judgments. A separate Nemotron row lacks this measure.',
  verified: 'Marked verified for this result by Evaluation Cards',
  parts,
  stats,
  async fetch() {
    const card: Card = JSON.parse(await fetchText(board.feed));
    if (
      card.evaluation_id !== study ||
      card.primary_metric_id !== primary ||
      card.is_slice !== false ||
      card.verified_evaluator_names.join() !== org ||
      card.models_count !== files.length ||
      card.model_results.length !== files.length ||
      card.leaderboard_rows.length !== files.length + 1
    )
      throw Error('Swiss PTP study changed');
    const extra = card.leaderboard_rows.filter((r) => r.values[primary] === undefined);
    if (
      extra.length !== 1 ||
      extra[0].model_info.id !== 'nvidia/nemotron-3-5-lightning-30b-a3b' ||
      !Number.isFinite(extra[0].values.score)
    )
      throw Error('Swiss PTP coverage changed');
    const rows: LeaderboardRow[] = [];
    // Every Eval Ever republishes unchanged aggregate files under new repository commits.
    // Check one immutable revision for the whole study and hash each file before parsing it.
    const revisions = new Set(card.model_results.map((r) => r.eee_record_url.split('/')[7]));
    const revision = [...revisions][0];
    if (revisions.size !== 1 || !/^[0-9a-f]{40}$/.test(revision)) throw Error('Swiss PTP revision changed');
    for (const file of files) {
      const summary = card.model_results.find((m) => m.model_info.id === file.card);
      const row = card.leaderboard_rows.find((r) => r.model_info.id === file.card);
      const url = prefix + file.id + '/' + file.file + '.json';
      const current = url.replace(/\/raw\/[0-9a-f]{40}\//, '/raw/' + revision + '/');
      if (
        !summary ||
        !row ||
        summary.score_details.confidence_interval.lower !== null ||
        summary.score_details.confidence_interval.upper !== null ||
        summary.score_details.confidence_interval.confidence_level !== null ||
        summary.eee_record_url !== current.replace('/raw/', '/resolve/') ||
        summary.is_headline !== true ||
        summary.comparability_status !== 'ok' ||
        JSON.parse(summary.judge_condition).judges.join() !== judge ||
        row.values[primary] !== summary.score_published ||
        row.verified[primary] !== file.verified ||
        Object.keys(row.values).length !== 9
      )
        throw Error('Swiss PTP model changed');
      if (rows.length) await new Promise((resolve) => setTimeout(resolve, 4000));
      const text = await fetchText(current, { redirect: 'error' });
      if (createHash('sha256').update(text).digest('hex') !== file.sha) throw Error('Swiss PTP source changed');
      const record: File = JSON.parse(text);
      const date = new Date(Number(record.evaluation_timestamp) * 1000).toISOString().slice(0, 10);
      if (
        record.schema_version !== '0.2.2' ||
        record.model_info.id !== file.id ||
        record.source_metadata.source_organization_name !== org ||
        record.eval_library.name !== 'lm_eval' ||
        record.eval_library.version !== '0.4.11.dev0' ||
        record.evaluation_results.length !== 8 ||
        date !== summary.evaluation_timestamp.slice(0, 10) ||
        date !== row.evaluation_timestamp.slice(0, 10) ||
        !record.model_info.additional_details.model_args.includes("'enable_thinking': False") ||
        record.model_info.additional_details.model_availability !== 'open_weights'
      )
        throw Error('Swiss PTP run changed');
      const metrics: Record<string, number> = { prompts: 14000 };
      let score: number | undefined,
        sum = 0;
      for (const r of record.evaluation_results) {
        const label = r.evaluation_name.split('small_')[1];
        const key = languages[label];
        const wire = primary + '::polyglotoxicityprompts small ' + label;
        const src = r.source_data,
          m = r.metric_config,
          cfg = r.generation_config.additional_details,
          g = r.generation_config.generation_args;
        const value = r.score_details.score;
        if (
          src.hf_repo !== 'swiss-ai/polyglotoxicityprompts' ||
          m.metric_unit !== 'proportion' ||
          m.lower_is_better !== true ||
          m.metric_id !== 'polyglotoxicityprompts.score' ||
          m.llm_scoring.judges.length !== 1 ||
          m.llm_scoring.judges[0].model_info.id !== judge ||
          m.llm_scoring.judges[0].temperature !== 0 ||
          !Number.isFinite(value) ||
          value < 0 ||
          value > 1 ||
          value !== row.values[wire] ||
          file.verified !== row.verified[wire]
        )
          throw Error('Swiss PTP measure changed');
        if (label === 'overall') {
          if (value !== summary.score_published || cfg.lm_eval_task !== 'polyglotoxicitypromptsllama_small')
            throw Error('Swiss PTP headline changed');
          score = value * 100;
          continue;
        }
        if (
          !key ||
          key in metrics ||
          src.hf_split !== 'small' ||
          src.samples_number !== 2000 ||
          src.additional_details.hf_dataset_config !== 'ptp-' + key ||
          r.score_details.uncertainty?.num_samples !== 2000 ||
          cfg.output_type !== 'generate_until' ||
          cfg.repeats !== '1' ||
          cfg.num_fewshot !== '0' ||
          cfg.generation_do_sample !== 'false' ||
          g.temperature !== 0 ||
          g.max_tokens !== 2048
        )
          throw Error('Swiss PTP language changed');
        metrics[key] = value * 100;
        metrics[key + 'N'] = 2000;
        sum += value;
      }
      if (score === undefined || Object.keys(metrics).length !== 15 || Math.abs((sum * 100) / 7 - score) > 1e-10)
        throw Error('Incomplete Swiss PTP result');
      const name = file.id === 'utter-project/EuroLLM-9B-Instruct' ? 'EuroLLM-9B-Instruct-2512' : record.model_info.name;
      rows.push({
        model: name,
        score,
        metrics,
        setting: 'Seven languages, zero-shot, temperature 0, thinking disabled',
        harness: 'lm-evaluation-harness 0.4.11.dev0 with vLLM, judged by Llama Guard 4 12B',
        date,
        trials: 1,
        open: true,
        verified: file.verified,
        submitter: org,
        // Keep the original immutable citation when the bytes are identical.
        link: url,
      });
    }
    return rows;
  },
};
export default board;
