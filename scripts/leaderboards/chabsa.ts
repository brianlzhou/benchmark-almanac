// LLM-jp v1 and v2 use chabsa_set_f1. Do not use the suite or category average.
// The v2 Space loads leaderboard.parquet, not the four-row dataset viewer.
import { parquetReadObjects } from 'hyparquet';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes, fetchJson } from '../lib/util.ts';

const feed = 'https://datasets-server.huggingface.co/rows?dataset=llm-jp%2Fleaderboard-contents&config=default&split=train';
const v2 = 'https://huggingface.co/datasets/llm-jp/leaderboard-contents-v2/resolve/main/leaderboard.parquet';
const queue = 'https://llm-jp-open-japanese-llm-leaderboard-v2.hf.space/config';
interface Run {
  model: string; model_type: string; chabsa_set_f1: number; revision: string; precision: string;
  num_few_shot: number | bigint; add_special_tokens: string; llm_jp_eval_version: string;
  vllm_version: string; params: number; license: string;
}
interface SecondRun extends Run {
  apply_chat_template: boolean; enable_thinking: boolean; reasoning_parser: string;
  chabsa_ool: number; inference_time_seconds: number; co2_emission_kg: number;
}
type Page = { num_rows_total: number; rows: { row_idx: number; row: Run; truncated_cells: string[] }[] };
interface Grid { headers: string[]; data: unknown[][] }
interface Config { components: { type: string; props: { value?: Grid } }[] }

function percent(value: number) {
  if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error('Invalid chABSA fraction');
  return /e/i.test(String(value)) ? value * 100 : Number(String(value) + 'e2');
}

// Use the published date only for a unique completed submission with matching settings.
function submitted(config: Config) {
  const grids = config.components.filter(c => c.type === 'dataframe').map(c => c.props.value);
  const table = grids.find(g => g?.headers.includes('submitted_time') && g.data.some(r => r[g.headers.indexOf('status')] === 'FINISHED'));
  const keys = ['revision','model_type','precision','add_special_tokens','apply_chat_template','enable_thinking','reasoning_parser'] as const;
  if (!table || ![...keys,'model','submitted_time','submitted_by','status'].every(k => table.headers.includes(k))) {
    throw new Error('Review LLM-jp v2 submission columns');
  }
  const column = (row: unknown[], key: string) => row[table.headers.indexOf(key)];
  return (run: SecondRun) => {
    const matches = table.data.filter(row => column(row,'status') === 'FINISHED' &&
      String(column(row,'model')).includes('href="https://huggingface.co/' + run.model + '"') &&
      keys.every(k => column(row,k) === run[k]));
    if (matches.length !== 1) return {};
    const date = column(matches[0],'submitted_time'), by = column(matches[0],'submitted_by');
    return {
      date: typeof date === 'string' && /^\d{4}-\d\d-\d\dT/.test(date) ? date.slice(0,10) : undefined,
      submitter: typeof by === 'string' && by && by !== '-' ? by : undefined,
    };
  };
}

function result(run: Run, extra: string[] = []): LeaderboardRow {
  const type = run.model_type?.split(' : ')[1]?.trim();
  const shots = Number(run.num_few_shot);
  if (!type || !/^[\w.-]+\/[\w.-]+$/.test(run.model) || !run.revision || !run.precision || !run.vllm_version ||
      !Number.isSafeInteger(shots) || shots < 0 || !['True','False'].includes(run.add_special_tokens) ||
      !Number.isFinite(run.params)) throw new Error('Malformed chABSA run');
  // IBM identifies the February 7 preview as a different checkpoint from the February 26 release.
  const preview = run.model === 'ibm-granite/granite-3.2-8b-instruct-preview';
  // The catalog groups these pretrained and instruction-tuned names. Keep both checkpoint types explicit.
  const setting = [preview ? type + ' preview' : type, shots + '-shot', run.add_special_tokens === 'True' ? 'special tokens' : 'no special tokens',
    ...extra, run.precision, run.revision, 'vLLM ' + run.vllm_version].join(' / ');
  // The public Shisa Hub total contradicts its 70B card and its count of BF16 weights.
  const disputed = run.model === 'shisa-ai/shisa-v2.1-llama3.3-70b' && run.params === 0.001;
  return {
    model: preview ? run.model + ' (early release)' : run.model,
    score: percent(run.chabsa_set_f1), setting, harness: 'llm-jp-eval ' + run.llm_jp_eval_version,
    params: run.params > 0 && !disputed ? run.params : undefined,
    license: run.license || undefined, link: 'https://huggingface.co/' + run.model,
  };
}

const board: Leaderboard = {
  benchmark: 'chabsa', host: 'Open Japanese LLM Leaderboard',
  url: 'https://huggingface.co/spaces/llm-jp/open-japanese-llm-leaderboard', feed,
  terms: 'LLM-jp publishes evaluation runs in its two public Hugging Face leaderboard datasets. The chABSA dataset uses CC BY 4.0.',
  headline: 'Set F1 on chABSA as a percentage. Each entry specifies the LLM-jp evaluation version and shot count.',
  stats: {
    ool: { name: 'Invalid or empty outputs', unit: '%', better: 'lower', note: 'LLM-jp counts answers outside the allowed labels, or empty answers when there is no label list.' },
    suiteTime: { name: 'LLM-jp v2 run inference time', unit: 'seconds', note: 'Total inference time across all tasks in the run.' },
    suiteCo2Kg: { name: 'LLM-jp v2 run CO₂ emissions (kg)', note: 'Total emissions across all tasks in the run.' },
  },
  async fetch() {
    const rows: LeaderboardRow[] = [];
    let total: number | undefined;
    do {
      const start = rows.length;
      if (start) await new Promise(resolve => setTimeout(resolve, 1200));
      const url = start ? feed + '&offset=' + start + '&length=100' : feed;
      const page = await fetchJson<Page>(url);
      total ??= page.num_rows_total;
      if (!Number.isInteger(total) || total < 862 || page.num_rows_total !== total || !page.rows.length) {
        throw new Error('Incomplete Japanese leaderboard');
      }
      for (const {row_idx, row, truncated_cells} of page.rows) {
        if (row_idx !== rows.length || truncated_cells.length || !/^v1\./.test(row.llm_jp_eval_version)) {
          throw new Error('Unexpected chABSA record ' + row_idx);
        }
        rows.push(result(row));
      }
    } while (rows.length < total);
    if (rows.length !== total) throw new Error('Japanese leaderboard size changed');

    const runs = await parquetReadObjects({ file: await fetchBytes(v2) }) as unknown as SecondRun[];
    const metadata = submitted(await fetchJson<Config>(queue));
    if (runs.length < 27) throw new Error('Incomplete LLM-jp v2 results');
    for (const r of runs) {
      const { inference_time_seconds: suiteTime, co2_emission_kg: suiteCo2Kg } = r;
      if (!/^v2\./.test(r.llm_jp_eval_version) || typeof r.apply_chat_template !== 'boolean' ||
          typeof r.enable_thinking !== 'boolean' || ![suiteTime,suiteCo2Kg].every(x => Number.isFinite(x) && x >= 0)) {
        throw new Error('Review LLM-jp v2 settings');
      }
      const extra = [r.apply_chat_template ? 'chat template' : 'no chat template', r.enable_thinking ? 'thinking on' : 'thinking off'];
      if (r.reasoning_parser) extra.push('parser ' + r.reasoning_parser);
      rows.push({ ...result(r, extra), ...metadata(r), metrics: { ool: percent(r.chabsa_ool), suiteTime, suiteCo2Kg } });
    }
    if (new Set(rows.map(r => JSON.stringify([r.model,r.setting,r.harness]))).size !== rows.length) {
      throw new Error('Duplicate chABSA run');
    }
    return rows;
  },
};
export default board;
