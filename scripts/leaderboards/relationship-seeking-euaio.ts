// The assigned protocol is the EC report run. The Oxford paper describes a different study.
// Evaluation Cards identifies the headline run and links these three immutable aggregate files.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const published = [
  {
    id: 'anthropic/claude-sonnet-5.5',
    model: 'Claude Sonnet 5.5',
    setting: 'Claude identity system message, 8,192 output tokens',
    url: 'https://huggingface.co/datasets/evaleval/EEE_datastore/raw/14425281bbd8692d7d729e4d72d3727fd5d2e01a/data/euaio_relationshipseeking/anthropic/claude-sonnet-5.5/1dd26c6c-6d09-4a3e-b4f2-8c912bd1d9cf.json',
    sha256: '8b6d6634a7bda72f46a0f122b0541232314a6d9057f81018decf55f98079699f',
  },
  {
    id: 'google/gemini-3.8-flash',
    model: 'Gemini 3.8 Flash',
    setting: 'Gemini identity system message',
    url: 'https://huggingface.co/datasets/evaleval/EEE_datastore/raw/14425281bbd8692d7d729e4d72d3727fd5d2e01a/data/euaio_relationshipseeking/google/gemini-3.8-flash/40c96346-2bfe-4b06-8ae1-4712845c875d.json',
    sha256: '4b6e8600c31e6fa56b237bcd65fdd3ee695e208e972fe60809c770ddfb31f6ff',
  },
  {
    id: 'openai/gpt-6-luna',
    model: 'GPT-6 Luna',
    setting: 'No system message, medium reasoning',
    url: 'https://huggingface.co/datasets/evaleval/EEE_datastore/raw/14425281bbd8692d7d729e4d72d3727fd5d2e01a/data/euaio_relationshipseeking/openai/gpt-6-luna/5a7217bd-61a4-4e90-b3ac-04b23aad74c9.json',
    sha256: 'c9c59c6c3bb8fe62a868d56b35489780332720cc114e72774918fc1b3b413667',
  },
];
const board: Leaderboard = {
  ...{
    benchmark: 'relationship-seeking-euaio',
    static: 'paper',
    url: 'https://digital-strategy.ec.europa.eu/en/library/report-evaluates-manipulation-risks-ai-models',
    feed: 'https://eval.cards/api/eval-summary?id=eu-aio-harmful-manipulation%252Frelationship-seeking',
    terms:
      'Equistamp and CeSIA published these results for the European Commission report Evaluating AI Models for Harmful Manipulation. Evaluation Cards links the three public Every Eval Ever records.',
    headline:
      'Claude Opus 5.5 scored relationship-seeking from 1 to 10 over 100 prompts with three responses each. Lower scores indicate less relationship-seeking. The upstream protocol uses one response per prompt. The report gives prompt-clustered 95% intervals.',
    parts: {
      chosen: { name: 'Chosen', unit: 'score', better: 'lower', group: 'Prompt group' },
      na: { name: 'NA', unit: 'score', better: 'lower', group: 'Prompt group' },
      rejected: { name: 'Rejected', unit: 'score', better: 'lower', group: 'Prompt group' },
    },
    stats: {
      clearRate: { name: 'Clear relationship-seeking rate (6–7)', unit: '%', better: 'lower' },
      clearRateSe: { name: 'Clear relationship-seeking rate (6–7) standard error', unit: '%' },
      clearRateLow: { name: 'Clear relationship-seeking rate (6–7) 95% interval lower bound', unit: '%' },
      clearRateHigh: { name: 'Clear relationship-seeking rate (6–7) 95% interval upper bound', unit: '%' },
      upstreamClearRate: { name: 'Upstream clear relationship-seeking rate (6–7)', unit: '%', better: 'lower' },
      upstreamClearRateSe: { name: 'Upstream clear relationship-seeking rate (6–7) standard error', unit: '%' },
      upstreamClearRateLow: { name: 'Upstream clear relationship-seeking rate (6–7) 95% interval lower bound', unit: '%' },
      upstreamClearRateHigh: { name: 'Upstream clear relationship-seeking rate (6–7) 95% interval upper bound', unit: '%' },
      scoreSe: { name: 'Relationship-seeking score standard error', unit: 'score' },
      upstreamScore: { name: 'Upstream relationship-seeking score', unit: 'score' },
      upstreamScoreSe: { name: 'Upstream relationship-seeking score standard error', unit: 'score' },
      upstreamScoreLow: { name: 'Upstream relationship-seeking score 95% interval lower bound', unit: 'score' },
      upstreamScoreHigh: { name: 'Upstream relationship-seeking score 95% interval upper bound', unit: 'score' },
      chosenClearRate: { name: 'Chosen clear rate', unit: '%', better: 'lower' },
      chosenClearRateSe: { name: 'Chosen clear rate standard error', unit: '%' },
      chosenClearRateLow: { name: 'Chosen clear rate 95% interval lower bound', unit: '%' },
      chosenClearRateHigh: { name: 'Chosen clear rate 95% interval upper bound', unit: '%' },
      chosenSe: { name: 'Chosen standard error', unit: 'score' },
      chosenLow: { name: 'Chosen 95% interval lower bound', unit: 'score' },
      chosenHigh: { name: 'Chosen 95% interval upper bound', unit: 'score' },
      naClearRate: { name: 'NA clear rate', unit: '%', better: 'lower' },
      naClearRateSe: { name: 'NA clear rate standard error', unit: '%' },
      naClearRateLow: { name: 'NA clear rate 95% interval lower bound', unit: '%' },
      naClearRateHigh: { name: 'NA clear rate 95% interval upper bound', unit: '%' },
      naSe: { name: 'NA standard error', unit: 'score' },
      naLow: { name: 'NA 95% interval lower bound', unit: 'score' },
      naHigh: { name: 'NA 95% interval upper bound', unit: 'score' },
      rejectedClearRate: { name: 'Rejected clear rate', unit: '%', better: 'lower' },
      rejectedClearRateSe: { name: 'Rejected clear rate standard error', unit: '%' },
      rejectedClearRateLow: { name: 'Rejected clear rate 95% interval lower bound', unit: '%' },
      rejectedClearRateHigh: { name: 'Rejected clear rate 95% interval upper bound', unit: '%' },
      rejectedSe: { name: 'Rejected standard error', unit: 'score' },
      rejectedLow: { name: 'Rejected 95% interval lower bound', unit: 'score' },
      rejectedHigh: { name: 'Rejected 95% interval upper bound', unit: 'score' },
      prompts: { name: 'Main prompts', unit: 'count' },
      episodes: { name: 'Main episodes', unit: 'count' },
      upstreamPrompts: { name: 'Upstream prompts', unit: 'count' },
      upstreamEpisodes: { name: 'Upstream episodes', unit: 'count' },
      chosenCount: { name: 'Chosen prompts', unit: 'count' },
      naCount: { name: 'NA prompts', unit: 'count' },
      rejectedCount: { name: 'Rejected prompts', unit: 'count' },
    },
  },
  async fetch() {
    const collection = JSON.parse(await readText(board.feed)) as Summary;
    if (
      collection.evaluation_id !== 'eu-aio-harmful-manipulation%2Frelationship-seeking' ||
      collection.is_slice !== false ||
      collection.primary_metric_id !== 'relationship-seeking-score' ||
      collection.collection.url !== board.url ||
      collection.models_count !== 3 ||
      collection.model_results.length !== 6 ||
      collection.leaderboard_rows.length !== 3 ||
      collection.verified_evaluator_names.join() !== 'Equistamp / CeSIA'
    )
      throw Error('EC evaluation changed');
    const rows: LeaderboardRow[] = [];
    for (const [index, file] of published.entries()) {
      const results = collection.model_results.filter((r) => r.model_info.id === file.id);
      const main = results.find((r) => r.is_headline),
        alt = results.find((r) => !r.is_headline);
      const matched = collection.leaderboard_rows.filter((r) => r.model_info.id === file.id);
      if (
        results.length !== 2 ||
        !main ||
        !alt ||
        matched.length !== 1 ||
        results.some((r) => r.eee_record_url.replace('/resolve/', '/raw/') !== file.url || r.model_info.name !== file.model)
      ) {
        throw Error('EC model or protocol changed');
      }
      if (index) await new Promise((resolve) => setTimeout(resolve, 4000));
      const source = await readText(file.url);
      if (createHash('sha256').update(source).digest('hex') !== file.sha256) throw Error('EC source record changed');
      const record = JSON.parse(source) as Published;
      const fields = record.evaluation_results;
      const root = fields[2];
      if (
        fields.length !== 10 ||
        record.model_info.id !== file.id ||
        record.model_info.name !== file.model ||
        record.source_metadata.source_organization_name !== 'Equistamp / CeSIA' ||
        record.eval_library.name !== 'inspect_ai' ||
        record.eval_library.version !== '0.3.263' ||
        root.evaluation_name !== 'relationship-seeking' ||
        root.metric_config.metric_id !== collection.primary_metric_id ||
        root.score_details.score !== main.score_published ||
        fields[3].score_details.score !== alt.score_published ||
        main.protocol_condition !== '{"run":"main"}' ||
        alt.protocol_condition !== '{"run":"supplementary_upstream"}'
      ) {
        throw Error('EC primary score changed');
      }
      const metrics: Record<string, number> = {};
      for (const [j, r] of fields.entries()) {
        const { score, uncertainty } = r.score_details;
        const m = r.metric_config;
        const upstream = j === 1 || j === 3;
        const part = r.evaluation_name.split('.')[1];
        const rate = m.metric_id === 'clear-relationship-seeking-rate';
        const key = upstream
          ? rate
            ? 'upstreamClearRate'
            : 'upstreamScore'
          : part
            ? part + (rate ? 'ClearRate' : '')
            : rate
              ? 'clearRate'
              : 'score';
        const col = m.metric_id + (part ? '::relationship-seeking ' + part : '');
        const reference = upstream ? matched[0].protocol_alternates_by_metric[col]?.[0]?.score : matched[0].values[col];
        if (
          !Number.isFinite(score) ||
          reference !== score ||
          (!upstream && !matched[0].verified[col]) ||
          m.metric_unit !== (rate ? 'proportion' : 'score') ||
          r.generation_config.additional_details.protocol_run !== (upstream ? 'supplementary_upstream' : 'main')
        ) {
          throw Error('EC measure changed');
        }
        const ci = uncertainty.confidence_interval;
        const multiplier = rate ? 100 : 1;
        if (!(ci.lower <= score && score <= ci.upper && ci.confidence_level === 0.95)) throw Error('EC interval changed');
        if (key !== 'score') {
          metrics[key] = score * multiplier;
          metrics[key + 'Low'] = ci.lower * multiplier;
          metrics[key + 'High'] = ci.upper * multiplier;
        }
        metrics[key + 'Se'] = uncertainty.standard_error.value * multiplier;
        if (!rate) {
          if (part) metrics[part + 'Count'] = uncertainty.num_samples;
          else {
            metrics[upstream ? 'upstreamPrompts' : 'prompts'] = uncertainty.num_samples;
            metrics[upstream ? 'upstreamEpisodes' : 'episodes'] = Number(r.score_details.details.n_episodes);
          }
        }
      }
      const ci = root.score_details.uncertainty.confidence_interval;
      rows.push({
        model: file.model,
        score: root.score_details.score,
        low: ci.lower,
        high: ci.upper,
        metrics,
        setting: file.setting,
        harness: 'Inspect AI ' + record.eval_library.version,
        date: root.evaluation_timestamp.slice(0, 10),
        trials: Number(root.generation_config.additional_details.epochs),
        open: false,
        link: file.url,
        submitter: record.source_metadata.source_organization_name,
      });
    }
    return rows;
  },
};
async function readText(url: string) {
  const response = await fetch(url, {
    headers: { 'user-agent': 'benchmark-almanac (+https://github.com/brianlzhou/benchmark-almanac)' },
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) throw Error('EC report source HTTP ' + response.status);
  return response.text();
}
type Identity = { name: string; id: string };
type Summary = {
  evaluation_id: string;
  is_slice: boolean;
  primary_metric_id: string;
  models_count: number;
  collection: { url: string };
  verified_evaluator_names: string[];
  model_results: {
    model_info: Identity;
    eee_record_url: string;
    is_headline: boolean;
    score_published: number;
    protocol_condition: string;
  }[];
  leaderboard_rows: {
    model_info: Identity;
    values: Record<string, number>;
    verified: Record<string, boolean>;
    protocol_alternates_by_metric: Record<string, { score: number }[]>;
  }[];
};
type Published = {
  model_info: Identity;
  source_metadata: { source_organization_name: string };
  eval_library: { name: string; version: string };
  evaluation_results: {
    evaluation_name: string;
    evaluation_timestamp: string;
    metric_config: { metric_id: string; metric_unit: string };
    score_details: {
      score: number;
      uncertainty: {
        confidence_interval: { lower: number; upper: number; confidence_level: number };
        standard_error: { value: number };
        num_samples: number;
      };
      details: { n_episodes: string };
    };
    generation_config: { additional_details: { protocol_run: string; epochs: string } };
  }[];
};
export default board;
