// LLM-jp names this group FA in both releases. The category consists of exactly
// the five Wikipedia Annotated Corpus tasks. Use the publisher's FA field before rounding.
// The current v2 Space loads leaderboard.parquet. Its older train split contains just four rows.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { parquetReadObjects } from 'hyparquet';
import { fetchBytes, fetchJson } from '../lib/util.ts';

const url = 'https://huggingface.co/spaces/llm-jp/open-japanese-llm-leaderboard';
const feed = 'https://datasets-server.huggingface.co/rows?dataset=llm-jp%2Fleaderboard-contents&config=default&split=train';
const updated = 'https://huggingface.co/datasets/llm-jp/leaderboard-contents-v2/resolve/main/leaderboard.parquet';
const config = 'https://llm-jp-open-japanese-llm-leaderboard-v2.hf.space/config';
const tasks = ['coreference', 'dependency', 'ner', 'pas', 'reading'];
// The catalog uses these bare names for entries that include instruction-tuned aliases.
const baseCheckpoints = new Set([
  'Qwen/Qwen2.5-7B', 'Qwen/Qwen2.5-32B', 'meta-llama/Llama-3.1-8B', 'meta-llama/Llama-3.2-3B',
  'meta-llama/Meta-Llama-3-70B', 'meta-llama/Meta-Llama-3-8B',
]);
type Entry = Record<string, unknown>;
type Page = { num_rows_total: number; partial?: boolean; rows: { row_idx: number; row: Entry; truncated_cells?: string[] }[] };
type Grid = { headers: string[]; data: unknown[][] };
type Space = { space_id: string; components: { type: string; props: { value?: Grid } }[] };

// Only the v2 Space publishes a queue. Associate a submission with one result
// only if both the model URL and every setting shared by the two sources agree.
function submissions(space: Space, runs: Entry[]) {
  if (space.space_id !== 'llm-jp/open-japanese-llm-leaderboard-v2') throw new Error('Wrong LLM-jp Space');
  const queues = space.components.flatMap(c => {
    const grid = c.props.value;
    return c.type === 'dataframe' && grid?.headers.includes('submitted_time') &&
      grid.data.some(row => row[grid.headers.indexOf('status')] === 'FINISHED') ? [grid] : [];
  });
  if (queues.length !== 1) throw new Error('Expected one LLM-jp v2 submission table');
  const { headers, data } = queues[0];
  const fields = ['revision', 'model_type', 'precision', 'add_special_tokens', 'apply_chat_template', 'enable_thinking', 'reasoning_parser'];
  for (const key of ['model', 'status', 'submitted_by', 'submitted_time', ...fields]) {
    if (headers.indexOf(key) < 0 || headers.indexOf(key) !== headers.lastIndexOf(key)) {
      throw new Error('Invalid LLM-jp submission field ' + key);
    }
  }
  const get = (row: unknown[], name: string) => row[headers.indexOf(name)];
  const matches = (row: unknown[], run: Entry) =>
    get(row, 'status') === 'FINISHED' &&
    String(get(row, 'model')).match(/^\s*<a\b[^>]*\shref="([^"]+)"/)?.[1] === 'https://huggingface.co/' + run.model &&
    fields.every(k => get(row, k) === run[k]);
  return (run: Entry): Pick<LeaderboardRow, 'date' | 'submitter'> => {
    const candidates = data.filter(row => matches(row, run));
    if (candidates.length !== 1 || runs.filter(r => matches(candidates[0], r)).length !== 1) return {};
    const timestamp = get(candidates[0], 'submitted_time');
    const submitter = get(candidates[0], 'submitted_by');
    if (typeof timestamp !== 'string' || !/^\d{4}-\d\d-\d\dT/.test(timestamp) || !Number.isFinite(Date.parse(timestamp)) ||
        typeof submitter !== 'string' || !submitter.trim() || submitter === '-') return {};
    return { date: timestamp.slice(0, 10), submitter };
  };
}

function ratio(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) throw new Error('Invalid LLM-jp rate');
  return value;
}

function entry(r: Entry, v2: boolean): LeaderboardRow {
  const { model, model_type, llm_jp_eval_version, vllm_version, precision, revision, add_special_tokens, params, license } = r;
  const shots = Number(r.num_few_shot);
  if (typeof model !== 'string' || !model.trim() || typeof model_type !== 'string' || !model_type.includes(' : ') ||
      typeof llm_jp_eval_version !== 'string' || !llm_jp_eval_version.startsWith(v2 ? 'v2.' : 'v1.') ||
      !vllm_version || !precision || !revision || r.num_few_shot == null || !Number.isInteger(shots) || shots < 0 ||
      !['True', 'False'].includes(String(add_special_tokens))) throw new Error('Invalid LLM-jp configuration');
  const score = ratio(r.FA);
  const metrics: Record<string, number> = {};
  let total = 0;
  for (const task of tasks) {
    const prefix = 'wiki_' + task + '_';
    const value = ratio(r[prefix + (task === 'reading' ? 'char_f1' : 'set_f1')]);
    total += value;
    metrics[task] = value * 100;
    if (v2) metrics[task + 'Ool'] = ratio(r[prefix + 'ool']) * 100;
  }
  // V1 stores FA and each part rounded independently to four decimals.
  if (Math.abs(score - total / tasks.length) > 0.000101) throw new Error('Recheck the LLM-jp FA task group');
  const type = model_type.split(' : ')[1].trim();
  const settings = [type, shots + '-shot', String(add_special_tokens) === 'True' ? 'special tokens' : 'no special tokens',
    String(precision), String(revision), 'vLLM ' + vllm_version];
  if (v2) {
    if (typeof r.apply_chat_template !== 'boolean' || typeof r.enable_thinking !== 'boolean') {
      throw new Error('Missing LLM-jp v2 settings');
    }
    settings.push(r.apply_chat_template ? 'chat template' : 'no chat template', r.enable_thinking ? 'thinking on' : 'thinking off');
    if (r.reasoning_parser) settings.push('parser ' + r.reasoning_parser);
    // LLM-jp gives these totals once for the whole evaluation across all tasks.
    const { inference_time_seconds, co2_emission_kg } = r;
    if (typeof inference_time_seconds !== 'number' || !Number.isFinite(inference_time_seconds) || inference_time_seconds < 0 ||
        typeof co2_emission_kg !== 'number' || !Number.isFinite(co2_emission_kg) || co2_emission_kg < 0) {
      throw new Error('Invalid LLM-jp v2 run totals');
    }
    metrics.suiteTime = inference_time_seconds;
    metrics.suiteCo2Kg = co2_emission_kg;
  }
  // IBM's preview and final 3.2 releases have different weights. Prevent
  // the shared resolver from removing the preview suffix here.
  if (baseCheckpoints.has(model) && type !== 'pretrained') throw new Error('Recheck LLM-jp checkpoint ' + model);
  const label = model === 'ibm-granite/granite-3.2-8b-instruct-preview' ? model + ' (early release)' :
    baseCheckpoints.has(model) ? model + ' (base checkpoint)' : model;
  // The Hub's total conflicts with its own BF16 count and the 70B model card.
  const disputed = v2 && model === 'shisa-ai/shisa-v2.1-llama3.3-70b' && params === 0.001;
  return {
    model: label, score: score * 100, metrics, setting: settings.join(' / '), harness: 'llm-jp-eval ' + llm_jp_eval_version,
    params: typeof params === 'number' && params > 0 && !disputed ? params : undefined, link: 'https://huggingface.co/' + model,
    license: typeof license === 'string' && license ? license : undefined, source: v2 ? 'v2' : undefined,
  };
}

const board: Leaderboard = {
  benchmark: 'kyoto-university-wikipedia-annotated-corpus',
  host: 'Open Japanese LLM Leaderboard',
  url, feed,
  terms: 'LLM-jp publishes model results through Hugging Face. Kyoto University distributes the annotated corpus under CC BY-SA 4.0.',
  headline: 'LLM-jp reports FA as the average F1 on all five corpus tasks. Reading uses character F1 and the other tasks use set F1.',
  sources: { v2: {
    name: 'Open Japanese LLM Leaderboard v2', url: url + '-v2', feed: updated,
    terms: 'LLM-jp publishes the v2 Parquet file and completed submissions on its public Hugging Face Space.',
  } },
  parts: {
    coreference: 'Coreference resolution', dependency: 'Dependency parsing', ner: 'Named entity recognition',
    pas: 'Predicate argument structure', reading: 'Reading prediction',
  },
  stats: {
    coreferenceOol: { name: 'Invalid outputs on coreference', unit: '%', better: 'lower' },
    dependencyOol: { name: 'Invalid outputs on dependencies', unit: '%', better: 'lower' },
    nerOol: { name: 'Invalid outputs on named entities', unit: '%', better: 'lower' },
    pasOol: { name: 'Invalid outputs on predicate arguments', unit: '%', better: 'lower' },
    readingOol: { name: 'Invalid outputs on readings', unit: '%', better: 'lower' },
    suiteTime: { name: 'Inference time across the full LLM-jp v2 suite', unit: 'seconds', better: 'lower' },
    suiteCo2Kg: { name: 'CO₂ emissions across the full LLM-jp v2 suite (kg)', better: 'lower' },
  },
  async fetch() {
    const rows: LeaderboardRow[] = [];
    let total: number | undefined;
    do {
      const offset = rows.length;
      if (offset) await new Promise(resolve => setTimeout(resolve, 1100));
      const page: Page = await fetchJson<Page>(offset ? feed + '&offset=' + offset + '&length=100' : feed);
      total ??= page.num_rows_total;
      if (page.partial || !Number.isInteger(total) || total < 862 || page.num_rows_total !== total || !page.rows.length) {
        throw new Error('Incomplete LLM-jp results');
      }
      for (const { row_idx, row, truncated_cells } of page.rows) {
        if (row_idx !== rows.length || truncated_cells?.length) throw new Error('Truncated LLM-jp page');
        rows.push(entry(row, false));
      }
    } while (rows.length < total);
    if (rows.length !== total) throw new Error('Changed LLM-jp row count');
    const newer = await parquetReadObjects({ file: await fetchBytes(updated) });
    if (newer.length < 27) throw new Error('Incomplete v2 leaderboard');
    const submission = submissions(await fetchJson<Space>(config), newer);
    for (const run of newer) rows.push({ ...entry(run, true), ...submission(run) });
    const keys = new Set(rows.map(r => JSON.stringify([r.model, r.harness, r.setting])));
    if (keys.size !== rows.length) throw new Error('Duplicate Kyoto corpus run');
    return rows;
  },
};
export default board;
