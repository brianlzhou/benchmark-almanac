// Full individual tasks from LLM-jp. Neither edition's suite AVG is a task score.
// The v2 Space reads leaderboard.parquet. Its dataset viewer has a different, four-row file.
import { parquetReadObjects } from 'hyparquet';
import { fetchBytes, fetchJson } from '../util.ts';
import type { LeaderboardRow } from '../../leaderboards/types.ts';

type Task = 'aio' | 'niilc' | 'jsem' | 'bigbenchhard_ja';
interface Run {
  model: string; model_type: string; revision: string; precision: string; add_special_tokens: string;
  num_few_shot: number | bigint; llm_jp_eval_version: string; vllm_version: string;
  license: string; params: number; enable_thinking?: boolean; apply_chat_template?: boolean;
  inference_time_seconds?: number; co2_emission_kg?: number;
  reasoning_parser?: string; [key: string]: unknown;
}
interface Page {
  num_rows_total: number;
  rows: { row_idx:number; row:Run; truncated_cells:string[] }[];
}
type Grid = {headers: string[]; data: unknown[][]};
type Config = {components: {type:string; props:{value?:Grid}}[]};
const v2Feed = 'https://huggingface.co/datasets/llm-jp/leaderboard-contents-v2/resolve/main/leaderboard.parquet';
const v2Queue = 'https://llm-jp-open-japanese-llm-leaderboard-v2.hf.space/config';

async function firstEdition(feed: string) {
  const out: Run[] = [];
  let total: number | undefined;
  do {
    if (out.length) await new Promise(resolve => setTimeout(resolve, 1200));
    const url = out.length ? feed + '&offset=' + out.length + '&length=100' : feed;
    const page = await fetchJson<Page>(url);
    total ??= page.num_rows_total;
    if (!Number.isSafeInteger(total) || total < 862 || page.num_rows_total !== total || !page.rows.length) {
      throw Error('Incomplete LLM-jp v1 page');
    }
    for (const item of page.rows) {
      if (item.row_idx !== out.length || item.truncated_cells.length || !/^v1\./.test(item.row.llm_jp_eval_version)) {
        throw Error('Unexpected LLM-jp v1 record');
      }
      out.push(item.row);
    }
  } while (out.length < total);
  if (out.length !== total) throw Error('LLM-jp v1 size changed during read');
  return out;
}

// Some completed submissions are repeated, and one request specifies a different reasoning parser.
// Never infer a date or a submitter from the model name alone.
function submissionMetadata(config: Config) {
  const table = config.components.find(c => c.type === 'dataframe' &&
    c.props.value?.headers.includes('submitted_time') && c.props.value.data.some(r => r[c.props.value!.headers.indexOf('status')] === 'FINISHED'))?.props.value;
  if (!table) throw Error('Missing LLM-jp v2 submission table');
  const fields = ['revision','model_type','precision','add_special_tokens','apply_chat_template','enable_thinking','reasoning_parser'];
  for (const field of [...fields,'status','model','submitted_by','submitted_time']) {
    if (!table.headers.includes(field)) throw Error('Missing LLM-jp v2 request field ' + field);
  }
  const get = (row: unknown[], field: string) => row[table.headers.indexOf(field)];
  return (run: Run) => {
    const matches = table.data.filter(r => get(r,'status') === 'FINISHED' &&
      String(get(r,'model')).includes('href="https://huggingface.co/' + run.model + '"') && fields.every(k => get(r,k) === run[k]));
    if (matches.length !== 1) return {};
    const when = get(matches[0], 'submitted_time');
    const submitter = get(matches[0], 'submitted_by');
    return {
      ...(typeof when === 'string' && /^\d{4}-\d\d-\d\dT/.test(when) ? { date: when.slice(0,10) } : {}),
      ...(typeof submitter === 'string' && submitter && submitter !== '-' ? { submitter } : {}),
    };
  };
}

// A single catalog ID covers a base name and its instruction-tuned alias.
// Keep the pretrained checkpoints distinct even when the run settings differ.
const sharedBaseNames = new Set([
  'meta-llama/Meta-Llama-3-8B', 'meta-llama/Meta-Llama-3-70B',
  'meta-llama/Llama-3.1-8B', 'meta-llama/Llama-3.2-3B',
  'Qwen/Qwen2.5-7B', 'Qwen/Qwen2.5-32B',
]);

function common(run: Run, v2: boolean): Omit<LeaderboardRow, 'score'> {
  const type = run.model_type?.split(' : ')[1]?.trim();
  const shots = Number(run.num_few_shot);
  if (!type || !/^[\w.-]+\/[\w.-]+$/.test(run.model) || !run.revision || !run.precision ||
      !Number.isInteger(shots) || shots < 0 || !['False','True'].includes(run.add_special_tokens) ||
      !run.vllm_version || !run.llm_jp_eval_version || !Number.isFinite(run.params)) throw Error('Malformed LLM-jp run');
  // The dataset can override the run-wide shot count. Preserve exactly what the leaderboard records.
  const settings = [type, shots + '-shot default', run.add_special_tokens === 'True' ? 'special tokens' : 'no special tokens'];
  if (v2) {
    if (typeof run.enable_thinking !== 'boolean' || typeof run.apply_chat_template !== 'boolean') throw Error('Missing LLM-jp chat settings');
    settings.push(run.apply_chat_template ? 'chat template' : 'no chat template', run.enable_thinking ? 'thinking on' : 'thinking off');
    if (run.reasoning_parser) settings.push('parser ' + run.reasoning_parser);
  }
  settings.push(run.precision, run.revision, 'vLLM ' + run.vllm_version);
  // The shared resolver drops an unknown '-preview' suffix, which would credit the production release.
  const model = run.model === 'ibm-granite/granite-3.2-8b-instruct-preview' ? run.model + ' (preview checkpoint)'
    : sharedBaseNames.has(run.model) && type === 'pretrained' ? run.model + ' (pretrained)' : run.model;
  // Shisa's model card identifies 70B. The Hub total conflicts with its BF16 count and v2 copied the smaller figure.
  const disputedSize = run.model === 'shisa-ai/shisa-v2.1-llama3.3-70b' && run.params === 0.001;
  return { model, setting: settings.join(' / '), harness: 'llm-jp-eval ' + run.llm_jp_eval_version,
    ...(run.license ? { license: run.license } : {}), ...(run.params > 0 && !disputedSize ? { params: run.params } : {}),
    link: 'https://huggingface.co/' + run.model };
}
function percent(run: Run, column: string) {
  const n = run[column];
  if (typeof n !== 'number' || !Number.isFinite(n) || n < 0 || n > 1) throw Error('Invalid LLM-jp ' + column);
  // Decimal shift preserves the published digit sequence for each percentage.
  return /e/i.test(String(n)) ? n * 100 : Number(String(n) + 'e2');
}
export async function llmJpTask(feed: string, task: Task): Promise<LeaderboardRow[]> {
  const rows: LeaderboardRow[] = [];
  const metric = task === 'jsem' ? '_exact_match' : '_char_f1';
  if (task !== 'bigbenchhard_ja') {
    for (const run of await firstEdition(feed)) rows.push({ ...common(run, false), score: percent(run, task + metric) });
  } else if (feed !== v2Feed) throw Error('BBH-ja requires LLM-jp v2');
  const runs = await parquetReadObjects({ file: await fetchBytes(v2Feed) }) as unknown as Run[];
  const submission = submissionMetadata(await fetchJson<Config>(v2Queue));
  if (runs.length < 27) throw Error('Incomplete LLM-jp v2 file');
  for (const run of runs) {
    if (!/^v2\./.test(run.llm_jp_eval_version)) throw Error('Changed LLM-jp v2 edition');
    const base = { ...common(run, true), ...submission(run) };
    // These two fields accompany a v2 submission. They are shared across tasks and prompts.
    const { inference_time_seconds: suiteTime, co2_emission_kg: suiteCo2Kg } = run;
    if (typeof suiteTime !== 'number' || !Number.isFinite(suiteTime) || suiteTime < 0 ||
        typeof suiteCo2Kg !== 'number' || !Number.isFinite(suiteCo2Kg) || suiteCo2Kg < 0) {
      throw Error('Invalid LLM-jp v2 run metadata');
    }
    if (task === 'bigbenchhard_ja') {
      for (const prompt of ['direct','cot']) {
        const key = task + '_' + prompt;
        const setting = (prompt === 'cot' ? 'Chain of thought' : 'Direct') + ' / ' + base.setting;
        rows.push({ ...base, setting, score: percent(run, key + '_exact_match'), metrics: { ool: percent(run, key + '_ool'), suiteTime, suiteCo2Kg } });
      }
    } else {
      const metrics: Record<string,number> = { ool: percent(run, task + '_ool'), suiteTime, suiteCo2Kg };
      if (metric === '_char_f1') metrics.exactMatch = percent(run, task + '_exact_match');
      rows.push({ ...base, score: percent(run, task + metric), metrics });
    }
  }
  return rows;
}
