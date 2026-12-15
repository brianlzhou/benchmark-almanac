// LLM-jp uses COMET WMT22 as the translation metric in both editions.
// Its MT category also includes ALT. Average only the two WikiCorpus directions.
// Keep the configuration checks and checkpoint distinctions of the separate Kyoto annotation reader.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { parquetReadObjects } from 'hyparquet';
import { fetchBytes, fetchJson } from '../lib/util.ts';

const url = 'https://huggingface.co/spaces/llm-jp/open-japanese-llm-leaderboard';
const feed =
  'https://datasets-server.huggingface.co/rows?dataset=llm-jp%2Fleaderboard-contents&config=default&split=train';
const updated = 'https://huggingface.co/datasets/llm-jp/leaderboard-contents-v2/resolve/main/leaderboard.parquet';
const config = 'https://llm-jp-open-japanese-llm-leaderboard-v2.hf.space/config';
const directions = [
  ['ej', 'e-to-j', 'ja'],
  ['je', 'j-to-e', 'en'],
] as const;
// The catalog uses these bare names for entries that include instruction-tuned aliases.
const baseCheckpoints = new Set([
  'Qwen/Qwen2.5-7B',
  'Qwen/Qwen2.5-32B',
  'meta-llama/Llama-3.1-8B',
  'meta-llama/Llama-3.2-3B',
  'meta-llama/Meta-Llama-3-70B',
  'meta-llama/Meta-Llama-3-8B',
]);
type Entry = Record<string, unknown>;
type Page = {
  num_rows_total: number;
  partial?: boolean;
  rows: { row_idx: number; row: Entry; truncated_cells?: string[] }[];
};
type Grid = { headers: string[]; data: unknown[][] };
type Space = { space_id: string; components: { type: string; props: { value?: Grid } }[] };

// Only the v2 Space publishes a queue. Associate a submission with one result
// only if both the model URL and every setting shared by the two sources agree.
function submissions(space: Space, runs: Entry[]) {
  if (space.space_id !== 'llm-jp/open-japanese-llm-leaderboard-v2') throw new Error('Wrong LLM-jp Space');
  const queues = space.components.flatMap((c) => {
    const grid = c.props.value;
    return c.type === 'dataframe' &&
      grid?.headers.includes('submitted_time') &&
      grid.data.some((row) => row[grid.headers.indexOf('status')] === 'FINISHED')
      ? [grid]
      : [];
  });
  if (queues.length !== 1) throw new Error('Expected one LLM-jp v2 submission table');
  const { headers, data } = queues[0];
  const fields = [
    'revision',
    'model_type',
    'precision',
    'add_special_tokens',
    'apply_chat_template',
    'enable_thinking',
    'reasoning_parser',
  ];
  for (const key of ['model', 'status', 'submitted_time', ...fields]) {
    if (headers.indexOf(key) < 0 || headers.indexOf(key) !== headers.lastIndexOf(key)) {
      throw new Error('Invalid LLM-jp submission field ' + key);
    }
  }
  const get = (row: unknown[], name: string) => row[headers.indexOf(name)];
  const matches = (row: unknown[], run: Entry) =>
    get(row, 'status') === 'FINISHED' &&
    String(get(row, 'model')).match(/^\s*<a\b[^>]*\shref="([^"]+)"/)?.[1] ===
      'https://huggingface.co/' + run.model &&
    fields.every((k) => get(row, k) === run[k]);
  return (run: Entry): Pick<LeaderboardRow, 'date'> => {
    const candidates = data.filter((row) => matches(row, run));
    if (candidates.length !== 1 || runs.filter((r) => matches(candidates[0], r)).length !== 1) return {};
    const timestamp = get(candidates[0], 'submitted_time');
    if (
      typeof timestamp !== 'string' ||
      !/^\d{4}-\d\d-\d\dT/.test(timestamp) ||
      !Number.isFinite(Date.parse(timestamp))
    )
      return {};
    return { date: timestamp.slice(0, 10) };
  };
}

function numeric(value: unknown, upper: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > upper)
    throw new Error('Invalid LLM-jp translation metric');
  return value;
}

function entry(r: Entry, v2: boolean): LeaderboardRow {
  const {
    model,
    model_type,
    llm_jp_eval_version,
    vllm_version,
    precision,
    revision,
    add_special_tokens,
    params,
    license,
  } = r;
  const shots = Number(r.num_few_shot);
  if (
    typeof model !== 'string' ||
    !/^[\w.-]+\/[\w.-]+$/.test(model) ||
    typeof model_type !== 'string' ||
    !model_type.includes(' : ') ||
    typeof llm_jp_eval_version !== 'string' ||
    !(v2 ? /^v2\.\d+\.\d+$/ : /^v1\.\d+\.\d+$/).test(llm_jp_eval_version) ||
    !vllm_version ||
    !precision ||
    !revision ||
    r.num_few_shot == null ||
    !Number.isInteger(shots) ||
    shots < 0 ||
    !['True', 'False'].includes(String(add_special_tokens))
  )
    throw new Error('Invalid LLM-jp configuration');
  if (typeof params !== 'number' || !Number.isFinite(params) || params < 0 || typeof license !== 'string')
    throw new Error('Invalid LLM-jp model metadata');
  if (typeof vllm_version !== 'string' || typeof precision !== 'string' || typeof revision !== 'string')
    throw new Error('Invalid LLM-jp revision');
  const metrics: Record<string, number> = {};
  let cometSum = 0;
  for (const [key, direction, target] of directions) {
    const prefix = 'wikicorpus-' + direction + '_';
    const comet = numeric(r[prefix + 'comet_wmt22'], 1);
    cometSum += comet;
    metrics[key] = comet * 100;
    metrics[key + 'Bert'] = numeric(r[prefix + 'bert_score_' + target + '_f1'], 1);
    metrics[key + 'Bleu'] = numeric(r[prefix + 'bleu_' + target], 100);
    if (v2) metrics[key + 'Ool'] = numeric(r[prefix + 'ool'], 1) * 100;
  }
  // The v1 feed rounds each field separately to four places. MT is a cross-check only.
  const altSum = numeric(r['alt-e-to-j_comet_wmt22'], 1) + numeric(r['alt-j-to-e_comet_wmt22'], 1);
  if (Math.abs(numeric(r.MT, 1) - (altSum + cometSum) / 4) > (v2 ? 1e-10 : 0.000101)) {
    throw new Error('Check LLM-jp translation tasks and primary metric');
  }
  const score = cometSum / 2;
  const type = model_type.split(' : ')[1].trim();
  if (!type) throw new Error('Unspecified LLM-jp model type');
  const settings = [
    type,
    shots + '-shot default' + (v2 ? ' (WikiCorpus 0-shot)' : ''),
    String(add_special_tokens) === 'True' ? 'special tokens' : 'no special tokens',
    String(precision),
    String(revision),
    'vLLM ' + vllm_version,
  ];
  if (v2) {
    if (typeof r.apply_chat_template !== 'boolean' || typeof r.enable_thinking !== 'boolean') {
      throw new Error('Missing LLM-jp v2 settings');
    }
    settings.push(
      r.apply_chat_template ? 'chat template' : 'no chat template',
      r.enable_thinking ? 'thinking on' : 'thinking off',
    );
    if (r.reasoning_parser) settings.push('parser ' + r.reasoning_parser);
    // LLM-jp gives these totals once for the whole evaluation across all tasks.
    const { inference_time_seconds, co2_emission_kg } = r;
    if (
      typeof inference_time_seconds !== 'number' ||
      !Number.isFinite(inference_time_seconds) ||
      inference_time_seconds < 0 ||
      typeof co2_emission_kg !== 'number' ||
      !Number.isFinite(co2_emission_kg) ||
      co2_emission_kg < 0
    ) {
      throw new Error('Invalid LLM-jp v2 run totals');
    }
    metrics.suiteTime = inference_time_seconds;
    metrics.suiteCo2Kg = co2_emission_kg;
  }
  // IBM's preview and final 3.2 releases have different weights. Prevent
  // the shared resolver from removing the preview suffix here.
  if (baseCheckpoints.has(model) && type !== 'pretrained') throw new Error('Recheck LLM-jp checkpoint ' + model);
  const label =
    model === 'ibm-granite/granite-3.2-8b-instruct-preview'
      ? model + ' (early release)'
      : baseCheckpoints.has(model)
        ? model + ' (base checkpoint)'
        : model;
  // The Hub's total conflicts with its own BF16 count and the 70B model card.
  const disputed = v2 && model === 'shisa-ai/shisa-v2.1-llama3.3-70b' && params === 0.001;
  return {
    model: label,
    score: score * 100,
    metrics,
    setting: settings.join(' / '),
    harness: 'llm-jp-eval ' + llm_jp_eval_version,
    params: typeof params === 'number' && params > 0 && !disputed ? params : undefined,
    link: 'https://huggingface.co/' + model,
    license: typeof license === 'string' && license ? license : undefined,
    source: v2 ? 'v2' : undefined,
  };
}

const board: Leaderboard = {
  benchmark: 'japanese-english-bilingual-corpus-of-wikipedias-kyoto-articles',
  host: 'Open Japanese LLM Leaderboard',
  url,
  feed,
  terms:
    'LLM-jp publishes aggregate results in the public Open Japanese LLM Leaderboard datasets. NICT provides the Kyoto WikiCorpus.',
  headline:
    'We average the English-to-Japanese and Japanese-to-English COMET WMT22 scores and multiply by 100. Each direction has equal weight.',
  sources: {
    v2: {
      name: 'Open Japanese LLM Leaderboard v2',
      url: url + '-v2',
      feed: updated,
      terms: 'LLM-jp publishes the v2 Parquet file and completed submissions on its public Hugging Face Space.',
    },
  },
  parts: {
    ej: { name: 'English to Japanese · COMET WMT22 × 100', unit: 'score', better: 'higher' },
    je: { name: 'Japanese to English · COMET WMT22 × 100', unit: 'score', better: 'higher' },
  },
  stats: {
    ejBert: { name: 'English to Japanese · BERTScore F1', unit: 'score', better: 'higher' },
    jeBert: { name: 'Japanese to English · BERTScore F1', unit: 'score', better: 'higher' },
    ejBleu: { name: 'English to Japanese · BLEU', unit: 'score', better: 'higher' },
    jeBleu: { name: 'Japanese to English · BLEU', unit: 'score', better: 'higher' },
    ejOol: { name: 'English to Japanese · invalid outputs', unit: '%', better: 'lower' },
    jeOol: { name: 'Japanese to English · invalid outputs', unit: '%', better: 'lower' },
    suiteTime: { name: 'Inference time across the full LLM-jp v2 suite', unit: 'seconds', better: 'lower' },
    suiteCo2Kg: { name: 'CO₂ emissions across the full LLM-jp v2 suite (kg)', better: 'lower' },
  },
  exactMetrics: ['ej', 'je', 'ejBert', 'jeBert', 'ejBleu', 'jeBleu', 'ejOol', 'jeOol', 'suiteTime', 'suiteCo2Kg'],
  async fetch() {
    const rows: LeaderboardRow[] = [];
    let total: number | undefined;
    do {
      const offset = rows.length;
      if (offset) await new Promise((resolve) => setTimeout(resolve, 1100));
      const page: Page = await fetchJson<Page>(offset ? feed + '&offset=' + offset + '&length=100' : feed);
      total ??= page.num_rows_total;
      if (
        page.partial ||
        !Number.isInteger(total) ||
        total < 862 ||
        page.num_rows_total !== total ||
        !page.rows.length
      ) {
        throw new Error('Incomplete LLM-jp results');
      }
      for (const { row_idx, row, truncated_cells } of page.rows) {
        if (row_idx !== rows.length || !Array.isArray(truncated_cells) || truncated_cells.length)
          throw new Error('Truncated LLM-jp page');
        rows.push(entry(row, false));
      }
    } while (rows.length < total);
    if (rows.length !== total) throw new Error('Changed LLM-jp row count');
    const newer = await parquetReadObjects({ file: await fetchBytes(updated) });
    if (newer.length < 27) throw new Error('Incomplete v2 leaderboard');
    const submission = submissions(await fetchJson<Space>(config), newer);
    for (const run of newer) rows.push({ ...entry(run, true), ...submission(run) });
    const keys = new Set(rows.map((r) => JSON.stringify([r.model, r.harness, r.setting])));
    if (keys.size !== rows.length) throw new Error('Duplicate WikiCorpus run');
    return rows;
  },
};
export default board;
