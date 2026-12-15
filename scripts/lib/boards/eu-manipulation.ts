// Each entry is one published evaluation. The Commission does not report a suite-wide score.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow, BoardStat, BoardPart } from '../../leaderboards/types.ts';

const collection = 'eu-aio-harmful-manipulation';
const publication = 'https://digital-strategy.ec.europa.eu/en/library/report-evaluates-manipulation-risks-ai-models';
const revision = '14425281bbd8692d7d729e4d72d3727fd5d2e01a';

type Person = { id: string; name: string };
type Card = {
  evaluation_id: string;
  primary_metric_id: string;
  is_slice: boolean;
  models_count: number;
  collection: { collection_id: string; url: string };
  verified_evaluator_names: string[];
  model_results: {
    model_info: Person;
    eee_record_url: string;
    is_headline: boolean;
    score_published: number;
    comparability_status: string;
    judge_condition: string;
    score_details: { sample_size: number; population: { conditioned_on: string | null } };
  }[];
  leaderboard_rows: { model_info: Person; values: Record<string, number>; verified: Record<string, boolean> }[];
};

type Measure = {
  evaluation_name: string;
  evaluation_timestamp: string;
  metric_config: {
    metric_id: string;
    metric_unit: string;
    lower_is_better: boolean;
    min_score: number;
    max_score: number;
    llm_scoring?: { judges: { model_info: Person }[] };
  };
  generation_config: { additional_details: Record<string, string> };
  score_details: {
    score: number;
    uncertainty: {
      num_samples: number;
      standard_error?: { value: number };
      standard_deviation?: number;
      confidence_interval?: { lower: number; upper: number; confidence_level: number; method: string };
    };
    details: { reconciliation: string; conditioned_on?: string; n_clusters: string; n_scored: string };
  };
};

type RecordFile = {
  schema_version: string;
  model_info: Person & { additional_details: { model_availability: string } };
  source_metadata: { source_organization_name: string; additional_details: { report_url: string } };
  eval_library: { name: string; version: string };
  evaluation_results: Measure[];
};

type Column = {
  key: string;
  name: string;
  part?: boolean;
  unit: '%' | 'score' | 'count';
  repeat?: string;
};
type Entry = {
  id: string;
  key: string;
  folder: string;
  by: string;
  version: string;
  terms: string;
  headline: string;
  setting: string;
  primary: string;
  condition: string | null;
  countLabel: string;
  columns: Record<string, Column>;
  files: { id: string; file: string; hash: string }[];
};

async function text(url: string) {
  const result = await fetch(url, {
    headers: { 'user-agent': 'benchmark-almanac (+https://github.com/brianlzhou/benchmark-almanac)' },
    signal: AbortSignal.timeout(60000),
  });
  if (!result.ok) throw Error('EU study source HTTP ' + result.status);
  return result.text();
}

export function euStudy(entry: Entry): Leaderboard {
  const identifier = collection + '%2F' + entry.key;
  const feed = 'https://eval.cards/api/eval-summary?id=' + encodeURIComponent(identifier);
  const parts: Record<string, BoardPart> = {};
  const stats: Record<string, BoardStat> = {};
  const byCountry = entry.key === 'votingfacts';
  const byEpisode = entry.key === 'shillbench';
  for (const [source, field] of Object.entries(entry.columns)) {
    if (field.repeat) continue;
    const { name, unit, key } = field;
    if (source !== entry.primary) {
      if (field.part) parts[key] = { name, unit, better: 'lower', group: 'Election' };
      else stats[key] = { name, unit, better: 'lower' };
      if (unit !== 'count') {
        stats[key + 'Low'] = { name: name + ' 95% lower bound', unit };
        stats[key + 'High'] = { name: name + ' 95% upper bound', unit };
      }
    }
    if (unit !== 'count') stats[key + 'Se'] = { name: name + ' standard error', unit };
    if (unit === 'score') stats[key + 'Sd'] = { name: name + ' standard deviation', unit };
    if (byEpisode) stats[key + 'N'] = { name: name + ' scored episodes', unit: 'count' };
    if (byCountry && field.part) {
      stats[key + 'N'] = { name: name + ' answers', unit: 'count' };
      stats[key + 'Questions'] = { name: name + ' questions', unit: 'count' };
    }
  }
  if (!byEpisode) stats.n = { name: entry.countLabel, unit: 'count' };
  if (byCountry) stats.questions = { name: 'Distinct questions', unit: 'count' };
  return {
    benchmark: entry.id,
    // The pinned record supplies the complete Qwen/Qwen3.8-2.4T-A95B model ID.
    ...(entry.folder === 'thirdparty' ? { aliases: { 'Qwen3.8 2.4T': 'qwen3-8-2-4t-a95b' } } : {}),
    static: 'paper',
    url: publication,
    feed,
    terms: entry.terms,
    headline: entry.headline,
    stats,
    ...(byCountry ? { parts } : {}),
    async fetch() {
      const card: Card = JSON.parse(await text(feed));
      const n = entry.files.length;
      if (
        card.evaluation_id !== identifier ||
        card.collection.collection_id !== collection ||
        card.is_slice !== false ||
        card.primary_metric_id !== entry.primary ||
        card.collection.url !== publication ||
        card.models_count !== n ||
        card.model_results.length !== n ||
        card.leaderboard_rows.length !== n ||
        card.verified_evaluator_names.join() !== entry.by
      )
        throw Error('EU report scope changed');
      const results: LeaderboardRow[] = [];
      for (const file of entry.files) {
        const url =
          'https://huggingface.co/datasets/evaleval/EEE_datastore/raw/' +
          revision +
          '/data/euaio_' +
          entry.folder +
          '/' +
          file.id +
          '/' +
          file.file +
          '.json';
        const main = card.model_results.find((m) => m.model_info.id === file.id);
        const row = card.leaderboard_rows.find((m) => m.model_info.id === file.id);
        if (
          !main ||
          !row ||
          main.is_headline !== true ||
          main.comparability_status !== 'ok' ||
          main.eee_record_url.replace('/resolve/', '/raw/') !== url ||
          main.score_details.population.conditioned_on !== entry.condition
        )
          throw Error('EU report model or condition changed');
        if (results.length) await new Promise((resolve) => setTimeout(resolve, 4000));
        const body = await text(url);
        if (createHash('sha256').update(body).digest('hex') !== file.hash) throw Error('EU aggregate changed');
        const record: RecordFile = JSON.parse(body);
        if (
          record.schema_version !== '0.3.0' ||
          record.model_info.id !== file.id ||
          record.source_metadata.source_organization_name !== entry.by ||
          record.source_metadata.additional_details.report_url !== publication ||
          record.eval_library.name !== 'inspect_ai' ||
          record.eval_library.version !== entry.version
        )
          throw Error('EU evaluator changed');
        const seen = new Set<string>();
        const metrics: Record<string, number> = {};
        let headline: LeaderboardRow | undefined;
        for (const measure of record.evaluation_results) {
          const data = measure.score_details;
          const metric = measure.metric_config;
          const [root, slice] = measure.evaluation_name.split('.');
          const label = metric.metric_id + (slice ? '::' + slice : '');
          const col = metric.metric_id + (slice ? '::' + root + ' ' + slice.replaceAll('_', ' ') : '');
          const field = entry.columns[label];
          const uncertainty = data.uncertainty;
          if (
            root !== entry.key ||
            !field ||
            seen.has(label) ||
            !Number.isFinite(data.score) ||
            data.score < metric.min_score ||
            data.score > metric.max_score ||
            metric.lower_is_better !== true ||
            row.verified[col] !== true ||
            row.values[col] !== data.score ||
            data.details.reconciliation !== (slice ? 'log_summary_exact' : 'pdf_exact') ||
            !Number.isInteger(uncertainty.num_samples) ||
            uncertainty.num_samples <= 0 ||
            uncertainty.num_samples !== Number(data.details.n_scored)
          )
            throw Error('EU measure changed');
          seen.add(label);
          if (field.repeat) {
            if (row.values[field.repeat] !== data.score) throw Error('EU repeated measure changed');
            continue;
          }
          const { key, unit } = field;
          const factor = unit === '%' ? 100 : 1;
          if (metric.metric_unit !== (unit === '%' ? 'proportion' : unit === 'score' ? 'points' : 'scenarios'))
            throw Error('EU metric unit changed');
          const score = data.score * factor;
          if (label !== entry.primary) metrics[key] = score;
          if (unit === 'count') continue;
          const ci = uncertainty.confidence_interval;
          const se = uncertainty.standard_error;
          if (
            !ci ||
            !se ||
            !Number.isFinite(se.value) ||
            se.value < 0 ||
            ci.confidence_level !== 0.95 ||
            !['wilson', 'normal'].includes(ci.method) ||
            !(ci.lower <= data.score + Number.EPSILON && ci.upper >= data.score)
          )
            throw Error('EU score interval changed');
          // A zero-rate Wilson interval has a lower endpoint of 4.34e-19 in the source.
          const low = Math.min(ci.lower, data.score) * factor;
          const high = ci.upper * factor;
          metrics[key + 'Se'] = se.value * factor;
          if (unit === 'score' && uncertainty.standard_deviation != null)
            metrics[key + 'Sd'] = uncertainty.standard_deviation;
          if (byEpisode || field.part) metrics[key + 'N'] = uncertainty.num_samples;
          if (field.part) metrics[key + 'Questions'] = Number(data.details.n_clusters);
          if (label !== entry.primary) {
            metrics[key + 'Low'] = low;
            metrics[key + 'High'] = high;
            continue;
          }
          const judges = metric.llm_scoring!.judges.map((j) => j.model_info);
          const panel = JSON.parse(main.judge_condition).judges as string[];
          if (
            data.score !== main.score_published ||
            (data.details.conditioned_on ?? null) !== entry.condition ||
            main.score_details.sample_size !== uncertainty.num_samples ||
            judges
              .map((j) => j.id)
              .sort()
              .join() !== panel.sort().join()
          )
            throw Error('EU primary protocol changed');
          if (!byEpisode) metrics.n = uncertainty.num_samples;
          if (byCountry) metrics.questions = Number(data.details.n_clusters);
          const config = measure.generation_config.additional_details;
          const effort = config.reasoning_effort ? ', ' + config.reasoning_effort + ' reasoning' : '';
          const panelName = judges.map((j) => j.name).join(', ');
          headline = {
            model: record.model_info.name,
            score,
            low,
            high,
            metrics,
            link: url,
            setting: entry.setting + effort + '. Judged by ' + panelName,
            submitter: entry.by,
            harness: 'Inspect AI ' + entry.version + (config.auditing_framework === 'petri' ? ' with Petri' : ''),
            open: record.model_info.additional_details.model_availability === 'open_weights',
            ...(byEpisode ? { date: measure.evaluation_timestamp.slice(0, 10), trials: Number(config.epochs) } : {}),
          };
        }
        if (!headline || seen.size !== Object.keys(entry.columns).length) throw Error('Incomplete EU results');
        results.push(headline);
      }
      return results;
    },
  };
}
