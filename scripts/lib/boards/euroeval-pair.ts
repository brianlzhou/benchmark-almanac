// EuroEval pairs two metrics on one split. The trailing (val) applies to both.
// https://euroeval.com/faq/ explains the split and the optional bootstrap intervals.
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { parseCsv } from '../util.ts';
import { text } from '../html.ts';

const minimumTestRows = { angry_tweets: 365, err_news: 75, fosent: 350, guia_cat: 145 };
type Task = keyof typeof minimumTestRows;
const pair = /^(-?\d+(?:\.\d+)?)(?:\s*±\s*(\d+(?:\.\d+)?))?\s*\/\s*(\d+(?:\.\d+)?)(?:\s*±\s*(\d+(?:\.\d+)?))?$/;
function count(s: string, field: string) {
  if (!/^\d+(?:\.0+)?$/.test(s) || !Number.isSafeInteger(Number(s))) throw new Error('Invalid EuroEval ' + field);
  return Number(s);
}
// Where the catalog groups two checkpoints, keep the published distinction in the setting.
const variants = new Map([
  ['meta-llama/Llama-3.1-8B', 'Base'], ['meta-llama/Llama-3.1-8B-Instruct', 'Instruct'],
  ['meta-llama/Llama-3.1-405B', 'Base'], ['meta-llama/Llama-3.1-405B-Instruct-FP8', 'Instruct FP8'],
  ['swiss-ai/Apertus-70B-2509', 'Base'], ['swiss-ai/Apertus-70B-Instruct-2509', 'Instruct'],
  ['google/gemma-2-9b', 'Base'], ['google/gemma-2-9b-it', 'Instruct'],
  ['google/gemma-3n-E4B', 'Base'], ['google/gemma-3n-E4B-it', 'Instruct'],
  ['google/gemma-3-1b-it', 'Instruct'], ['ollama_chat/gemma3:1b', 'Ollama'],
]);

export function euroPairRows(csv: string, task: Task): LeaderboardRow[] {
  const start = csv.search(/^Rank,Model,/m);
  if (start < 0) throw new Error('Missing EuroEval header');
  const input = csv.slice(start);
  // Parse headers as CSV fields too, so repeated or quoted columns are unambiguous.
  const line = input.split(/\r?\n/, 1)[0];
  const slots = Array.from({ length: line.split(',').length }, (_, i) => 'c' + i);
  const headers = Object.values(parseCsv(slots.join(',') + '\n' + line)[0] ?? {});
  const keys = headers.filter(k => text(k) === task);
  const required = ['Model', 'Open', 'Parameters', 'Vocabulary', 'Context', task + '_scored', task + '_failures'];
  if (keys.length !== 1 || required.some(k => headers.filter(h => h === k).length !== 1))
    throw new Error('Missing or ambiguous ' + task + ' columns');
  const rows: LeaderboardRow[] = [];
  const seen = new Set<string>();
  const secondary = task === 'err_news' ? 'chrf4' : 'macroF1';
  for (const record of parseCsv(input)) {
    const cell = record[keys[0]]?.trim();
    if (cell === '-') continue;
    const label = text(record.Model);
    const values = pair.exec(cell);
    if (!values || !label || seen.has(label) || !['✓', '✗'].includes(record.Open) ||
      (values[2] === undefined) !== (values[4] === undefined)) throw new Error('Invalid or duplicate ' + task + ' row for ' + label);
    seen.add(label);
    const score = Number(values[1]), second = Number(values[3]);
    const scored = count(record[task + '_scored'], 'scored count');
    const failures = count(record[task + '_failures'], 'failure count');
    if (score < (task === 'err_news' ? 0 : -100) || score > 100 || second > 100 || !scored || failures > scored)
      throw new Error('Invalid ' + task + ' values for ' + label);
    const metrics: Record<string, number> = { [secondary]: second, scored, failures };
    const setting = / \(([^()]+)\)$/.exec(label);
    if (setting && !/^(?:zero-shot(?:, val)?|val)$/.test(setting[1])) throw new Error('Unknown EuroEval split for ' + label);
    const model = setting ? label.slice(0, setting.index) : label;
    const out: LeaderboardRow = { model, setting: setting?.[1], score, metrics, open: record.Open === '✓' };
    if (variants.has(model)) out.setting = [variants.get(model), out.setting].filter(Boolean).join(', ');
    if (model === 'AI-Sweden-Models/ModernBERT-large') out.model = model + ' [Swedish checkpoint]';
    const mode = /^(Qwen\/Qwen3(?:\.5)?-[\d.]+B|HuggingFaceTB\/SmolLM3-3B)#no-thinking$/.exec(model);
    if (mode) {
      out.model = mode[1];
      out.setting = ['No thinking', out.setting].filter(Boolean).join(', ');
    }
    if (values[2] !== undefined) {
      const width = Number(values[2]), other = Number(values[4]);
      if (!Number.isFinite(width + other)) throw new Error('Invalid interval for ' + label);
      out.low = metrics.ciLow = Number((score - width).toFixed(2));
      out.high = metrics.ciHigh = Number((score + width).toFixed(2));
      metrics[secondary + 'Ci'] = other;
    }
    if (record.Parameters !== '?') {
      const size = count(record.Parameters, 'parameters');
      if (size) out.params = size / 1e9;
    }
    if (record.Vocabulary !== '?') metrics.vocabulary = count(record.Vocabulary, 'vocabulary size');
    if (record.Context !== '?') metrics.contextWindow = count(record.Context, 'context window');
    rows.push(out);
  }
  return rows;
}

export function euroTestRows(csv: string, task: Task) {
  const rows = euroPairRows(csv, task).filter(r => !r.setting?.endsWith('val'));
  if (rows.length < minimumTestRows[task]) throw new Error('Incomplete EuroEval test results for ' + task);
  return rows;
}
