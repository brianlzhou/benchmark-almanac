// Every Eval Ever (MIT) on Hugging Face permits public reads. The underlying
// sources keep their terms. Read aggregate JSON only, never sample sidecars.
// A run can appear on the Hub, EEE and the evaluator's CSV. Pin it once here.
// These are supplementary tables, not entries on the authors' leaderboards.
import { createHash } from 'node:crypto';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../../src/lib/measure-tables.ts';

const tree = 'https://huggingface.co/api/datasets/evaleval/EEE_datastore/tree/main/data/';
const store = 'https://huggingface.co/datasets/evaleval/EEE_datastore/raw/';
const aion = { repo: 'microsoft/Aion-1.0-Instruct-2.3B', id: 'aion-1-0-instruct-2-3b', revision: 'c29e95f3e7ad3df7f539aba7c362d3f654091563' };
const liquid = { repo: 'LiquidAI/LFM2.5-230M', id: 'lfm2-5-230m', revision: '40cb2ad3b3044d5a41eee083a6103c8b523afa45' };
const batch = '4a1ed1811275e3364b0c9ed8f97f62a14f60e06b'; // EEE #282
// Dates and cap counts come from AlElG's run reports. An EEE timestamp
// can be the following UTC day or the end of a run spanning several days.
type Pin = { model: typeof aion; commit: string; file: string; sha256: string; when: string; capped?: number };
const pins = {
  ifbench: [
    { model: aion, commit: 'c99813b16a1bec31d94b206a94bb2349ef995b09', when: '9', file: '47c920d7-83a1-40a9-9d2a-4fb28db05233', capped: 4,
      sha256: '59ffbafa2c8a4193a041d0b8b501320faf25d81fb2861a2087505eebf4a0363a' },
    { model: liquid, commit: batch, when: '13', file: '27d4da1e-9fa4-40c2-a588-e1e9a8b232f2', capped: 7,
      sha256: 'b8aad2480737b59238a72c0d580446b370b7d132046b8e906652362c66044b34' },
  ],
  ifeval: [
    { model: aion, commit: batch, when: '13', file: 'cde6be3d-1a1e-4f42-8942-28ba3763d68f', capped: 3,
      sha256: '77547150f3005f0884b35afdfe777592c0a5d609adcc5be3ae5808f4fbb81116' },
    { model: liquid, commit: batch, when: '13', file: '60bfd10b-aa38-4ea5-8d59-087847c1e308', capped: 13,
      sha256: '0a576e734b04f3bf5c1cce03ec6c4538d4fe69c5cf8c63e23c96b1780cc4016a' },
  ],
  ruler: [
    { model: aion, commit: 'f21e03c0e0640fa680015f90d309bd6c3ccf93ff', when: '10 to 12', file: '9b6a1a0f-28d9-4520-9160-9e2b599e4594',
      sha256: 'ada61b4bba6335db329e9cf4169a6335619e0eb93b46ff8003246dae4c418fca' },
    { model: liquid, commit: batch, when: '12', file: '3b6733e3-419b-481a-9989-befdd1ea976e',
      sha256: '6e2566499ace084f7e50ca26fb586c6ac7adf145db1e6e44f7e596ad8337e907' },
  ],
} satisfies Record<string, Pin[]>;

type Benchmark = keyof typeof pins;
type Result = {
  evaluation_result_id: string;
  metric_config: { metric_id: string; metric_unit: string; lower_is_better: boolean };
  score_details: { score: number; details: Record<string, string> };
  source_data: { additional_details: Record<string, string> };
};
type Aggregate = {
  schema_version: string;
  model_info: { id: string; additional_details: { revision: string }; inference_engine: { version: string } };
  source_metadata: { source_type: string; evaluator_relationship: string; source_organization_name: string; additional_details: { evidence_url: string } };
  evaluation_results: Result[];
};

function check(valid: unknown, what: string): asserts valid {
  if (!valid) throw new Error('Review changed Every Eval Ever ' + what);
}
const score = (name: string, definition: string): MeasureColumn => ({ name, definition, unit: '%', kind: 'score', better: 'higher' });
const count = (name: string, definition: string): MeasureColumn => ({ name, definition, unit: 'count', kind: 'stat', better: null });
const percent = (n: number) => Number(n.toFixed(2));

// Aion's first IFBench record carries the other three metrics as pass counts
// under the loose prompt result. Read the denominators from each metric.
export function instructionRows(id: 'ifbench' | 'ifeval', results: Result[], model: string, label: string, mean?: number): MeasureRow[] {
  const rates = new Map<string, { passed: number; total: number; value: number }>();
  function add(id: string, passed: string, total: string, value: number) {
    check(!rates.has(id) && /^\d+$/.test(passed) && /^[1-9]\d*$/.test(total) &&
      +passed <= +total && Math.abs(value - 100 * +passed / +total) < 1e-8, 'accuracy or counts');
    rates.set(id, { passed: +passed, total: +total, value: percent(value) });
  }
  for (const r of results) {
    const d = r.score_details.details;
    check(r.evaluation_result_id === id + '.' + r.metric_config.metric_id, 'metric identity');
    add(r.metric_config.metric_id, d.passed, d.total, r.score_details.score);
    if (results.length === 1) {
      for (const k of ['prompt_strict', 'instruction_strict', 'instruction_loose']) {
        const [p, n] = d[k].split('/');
        add(k.replace('_', '_level_'), p, n, 100 * +p / +n);
      }
    }
  }
  const rows: MeasureRow[] = ['prompt', 'instruction'].map(level => {
    const strict = rates.get(level + '_level_strict'), loose = rates.get(level + '_level_loose');
    const expected = id === 'ifbench' ? [300, 344] : [541, 834];
    check(rates.size === 4 && strict && loose && strict.total === loose.total &&
      strict.total === expected[level === 'prompt' ? 0 : 1], 'instruction metrics');
    return { label, model, setting: level === 'prompt' ? 'Prompts' : 'Instructions',
      values: [strict.value, loose.value, strict.passed, loose.passed, strict.total] };
  });
  // Only Aion's IFEval report publishes a strict mean. Never infer one for a different run.
  if (mean !== undefined) rows.push({ label, model, setting: 'Mean of prompt and instruction accuracy', values: [mean, null, null, null, null] });
  return rows;
}

const tasks = {
  niah_single_1: 'One number in noise', niah_single_2: 'One number in essays', niah_single_3: 'One UUID in essays',
  niah_multikey_1: 'Multiple keys in essays', niah_multikey_2: 'Multiple word keys', niah_multikey_3: 'Multiple UUID keys',
  niah_multivalue: 'Multiple values', niah_multiquery: 'Multiple queries', vt: 'Variable tracking',
  cwe: 'Common words', fwe: 'Frequent words', qa_1: 'SQuAD', qa_2: 'HotpotQA',
};

export function rulerRows(results: Result[], model: string, label: string): MeasureRow[] {
  check(results.length === 4, 'RULER lengths');
  return [4096, 8192, 16384, 32768].map(tokens => {
    const r = results.find(item => item.evaluation_result_id === 'ruler.classic.' + tokens);
    const info = r?.source_data.additional_details;
    check(r && info?.context_tokens === String(tokens) && info.samples_number === '6500' &&
      info.samples_per_task === '500' && info.seed === '42' && r.metric_config.metric_id === 'macro_average', 'RULER protocol');
    const { details, score } = r.score_details;
    const values = Object.keys(tasks).map(key => {
      const v = details[key];
      check(/^\d+(\.\d+)?$/.test(v) && Number(v) <= 100, 'RULER task ' + key);
      return Number(v);
    });
    check(Object.keys(details).length === 13 && Math.abs(values.reduce((a, b) => a + b, 0) / 13 - score) < 1e-8, 'RULER task mean');
    return { label, model, setting: tokens / 1024 + 'K · ' + tokens.toLocaleString('en-US') + ' tokens', values: [percent(score), ...values] };
  });
}

type Read = (url: string) => Promise<string>;
async function verified(read: Read, url: string, digest: string) {
  const body = await read(url);
  check(createHash('sha256').update(body).digest('hex') === digest, 'record ' + url);
  return body;
}

// Check the current collection too, so a contributor only needs to submit to
// EEE. A new file needs review for source permission and protocol equivalence.
export function reviewCollection(id: Benchmark, body: string) {
  const entries: { type: string; path: string; oid: string }[] = JSON.parse(body);
  check(Array.isArray(entries) && entries.length < 100, id + ' directory size or pagination');
  const files = new Map<string, string>();
  for (const e of entries) {
    if (e.type === 'directory' || e.path.endsWith('_samples.jsonl')) continue;
    check(e.type === 'file' && e.path.startsWith('data/' + id + '/') && e.path.endsWith('.json') &&
      !files.has(e.path) && /^[a-f0-9]{40}$/.test(e.oid), id + ' directory entry');
    files.set(e.path, e.oid);
  }
  for (const pin of pins[id]) {
    const path = 'data/' + id + '/' + pin.model.repo + '/' + pin.file + '.json';
    check(files.has(path), 'missing ' + path);
  }
  return files;
}

export async function independentTables(id: Benchmark, retrieved: string, read: Read): Promise<MeasureTable[]> {
  const files = reviewCollection(id, await read(tree + id + '?recursive=true&limit=100'));
  const tables: MeasureTable[] = [];
  for (const pin of pins[id]) {
    const { repo, id: model, revision } = pin.model;
    const path = 'data/' + id + '/' + repo + '/' + pin.file + '.json';
    const url = store + pin.commit + '/' + path;
    const body = await verified(read, url, pin.sha256);
    const oid = createHash('sha1').update('blob ' + Buffer.byteLength(body) + '\0').update(body).digest('hex');
    check(files.get(path) === oid, 'current record ' + path);
    files.delete(path);
    const data: Aggregate = JSON.parse(body);
    const { source_metadata: meta, evaluation_results: results, model_info: info } = data;
    check(data.schema_version === '0.3.0' && meta.source_organization_name === 'AlElG' &&
      meta.source_type === 'evaluation_run' && meta.evaluator_relationship === 'third_party' &&
      info.id === repo && info.additional_details.revision === revision &&
      results.every(r => r.metric_config.metric_unit === 'percent' && r.metric_config.lower_is_better === false), 'scope ' + url);
    const label = repo.split('/')[1];
    const shared = { key: 'alelg-' + model + '-202612', title: 'AlElG’s independent evaluation of ' + label, retrieved };
    const setup = 'AlElG tested the original BF16 checkpoint (' + revision.slice(0, 8) + ') on December ' + pin.when +
      ', 2026. The run used an Apple M5 Max and Transformers ' + info.inference_engine.version + '. ';
    if (id === 'ruler') {
      const prefill = pin.model === aion ? 'each prompt in chunks of 512 tokens' : 'each prompt in one pass';
      tables.push({ ...shared, source: url.replace('/raw/', '/blob/'), locator: 'Every Eval Ever · AlElG’s RULER classic results',
        condition: setup + 'Each budget includes NVIDIA’s answer allowance. AlElG used the native chat template, NVIDIA’s answer prefixes and greedy decoding with seed 42.',
        note: 'The model processed ' + prefill + ' before decoding. Each task has 500 prompts. Each length has its own mean across the 13 tasks.',
        columns: [score('Mean', 'The evaluator gives all 13 tasks equal weight at this length.'),
          ...Object.entries(tasks).map(([key, name]) => score(name, 'RULER classic task ' + key + ', over 500 prompts.'))],
        rows: rulerRows(results, model, label) });
    } else {
      check('capped' in pin, 'missing output limit count');
      const evidence = meta.additional_details.evidence_url;
      const source = evidence.includes('/tree/') ? evidence.replace('/tree/', '/blob/') + '/README.md' : evidence;
      let mean: number | undefined;
      if (id === 'ifeval' && pin.model === aion) {
        const report = await verified(read, source.replace('/blob/', '/raw/'), '883b69ae19513ca781e4c9292b7c962d56d83c1de5430b29acb1c7579f35e5f3');
        const printed = report.match(/strict mean was (\d+\.\d+)%/);
        check(printed, 'published IFEval mean');
        mean = Number(printed[1]);
      }
      const primary = id === 'ifbench' ? 'AlElG reports loose prompt accuracy as the primary score. Ai2’s IFBench verifier' : 'Google’s IFEval verifier';
      tables.push({ ...shared, source, locator: 'AlElG’s report · counts from Every Eval Ever',
        condition: setup + 'Each prompt received one greedy response with the native chat template and a limit of 2,048 new tokens.',
        note: primary + ' counts a prompt as correct when all its instructions pass. The totals include ' + pin.capped + ' responses that reached the limit without an end token.',
        columns: [score('Strict', 'Accuracy under the strict check.'), score('Loose', 'Accuracy under the loose check.'),
          count('Strict passes', 'Items that passed the strict check.'), count('Loose passes', 'Items that passed the loose check.'),
          count('Total', 'Number of prompts or individual instructions in the row.')],
        rows: instructionRows(id, results, model, label, mean) });
    }
  }
  for (const path of files.keys()) console.warn('Review new Every Eval Ever record: ' + JSON.stringify(path));
  return tables;
}
