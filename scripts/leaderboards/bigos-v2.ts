// The Polish ASR Leaderboard V2 publishes test and validation as separate rankings.
// Read only the test scope. Neither reference audio nor transcripts are required.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://huggingface.co/spaces/michaljunczyk/pl-asr-leaderboard-v2';
const data = url + '/resolve/main/data/';
const test = data + 'paper/';
const feed = test + 'bootstrap_cis.tsv';
const names = ['all', 'blanks', 'dict', 'lowercase', 'none', 'punct', 'tags', 'whisper'];
type Row = Record<string, string>;
type System = {
  codename: string;
  shortname: string;
  license?: string;
  parameters_m?: number;
  training_data_hours?: number;
};
type Manifest = {
  schema_version: number;
  view: string;
  split: string;
  n_systems: number;
  systems: string[];
  n_common_ids: number;
  ranking: { statistic: string; norm_type: string; n_ranked_systems: number; bootstrap: { confidence: number } };
  measured: { per_system: Record<string, [string, string]> };
};

function check(pass: unknown, detail: string): asserts pass {
  if (!pass) throw new Error('BIGOS V2: ' + detail);
}
function number(v: string, field: string) {
  check(v?.trim() && Number.isFinite(Number(v)) && Number(v) >= 0, 'invalid ' + field);
  return Number(v);
}
// The aggregate files contain no escapes, quoted fields, or embedded tabs.
function tsv(text: string): Row[] {
  const [header, ...rows] = text.trimEnd().split(/\r?\n/);
  const keys = header.split('\t');
  check(
    keys[0] === 'system' && new Set(keys).size === keys.length && rows.length,
    'missing or invalid TSV header',
  );
  return rows.map((line) => {
    const cells = line.split('\t');
    check(cells.length === keys.length && cells[0], 'invalid TSV row');
    return Object.fromEntries(keys.map((k, i) => [k, cells[i]]));
  });
}
function index<T>(rows: T[], key: (r: T) => string) {
  const map = new Map(rows.map((row) => [key(row), row]));
  check(map.size === rows.length && !map.has(''), 'empty or duplicate key');
  return map;
}
// Only the two documented numeric fields are read from the flat price and speed registries.
function rates(text: string, pricing: boolean) {
  const values = new Map<string, number>();
  let id = '';
  for (const line of text.split(/\r?\n/)) {
    const heading = line.match(/^  ([\w.-]+):\s*$/);
    if (heading) id = heading[1];
    const entry = pricing ? line.match(/^    price_per_minute: (\S+)\s*$/) : line.match(/^  ([\w.-]+): (\S+)\s*$/);
    if (!entry) continue;
    const code = pricing ? id : entry[1];
    check(code && !values.has(code), 'invalid or duplicate rate for ' + code);
    values.set(code, number(entry[pricing ? 1 : 2], code));
  }
  check(values.size, 'empty rate table');
  return values;
}
const stats: Record<string, BoardStat> = {};
function stat(key: string, name: string, unit = '%', better?: 'higher' | 'lower', note?: string) {
  stats[key] = { name, unit, ...(better ? { better } : {}), ...(note ? { note } : {}) };
}
for (const [key, label] of Object.entries({
  mean_utt_weighted: 'Mean utterance WER',
  mean_utt_weighted_macro: 'Subset mean of utterance WER',
  median_corpus_wer: 'Median corpus WER',
  pooled_corpus_wer: 'Pooled corpus WER',
  ser: 'Mean sentence error rate',
  cer: 'Mean character error rate',
  mer: 'Mean match error rate',
}))
  stat(key, label, '%', 'lower');
for (const name of names.slice(1))
  stat(
    'norm_' + name,
    'WER · ' + name + ' normalization',
    '%',
    'lower',
    'Unweighted mean of the 24 corpus error rates for this normalization.',
  );
stat(
  'priceMinute',
  'List price per audio minute',
  'usd',
  'lower',
  'Provider price on the leaderboard. Local compute and the cost of a complete run are excluded.',
);
stat(
  'rtfx',
  'Real-time factor',
  'speedup',
  'higher',
  'Audio duration divided by processing time on the reported hardware.',
);
stat('bertF1', 'BERTScore F1', 'score', 'higher');
stat('entityError', 'Entity error rate', '%', 'lower', 'Mean over utterances with at least one named entity.');
stat('entityLow', 'Entity error rate · lower 95% bound', '%');
stat('entityHigh', 'Entity error rate · upper 95% bound', '%');
stat('entityN', 'Utterances with named entities', 'count');
stat('entities', 'Named entities', 'count');
stat('missingEntities', 'Missing entities', 'count', 'lower');
stat('trainHours', 'Reported training hours', 'hours');
stat('samples', 'Test utterances', 'count');
stat('wordErrors', 'Word errors', 'count', 'lower');
stat('referenceWords', 'Reference words', 'count');
stat('charErrors', 'Character errors', 'count', 'lower');
stat('referenceChars', 'Reference characters', 'count');

const board: Leaderboard = {
  benchmark: 'bigos-v2',
  // The catalog explicitly identifies these systems. The short Qwen name otherwise
  // resolves to the similarly named text model.
  aliases: {
    'qwen3_1.7b': 'qwen3-asr-1-7b',
    whisper_turbo: 'whisper-large-v3-turbo',
    azure_gpt4o_mini: 'gpt-4o-mini-transcribe',
  },
  url,
  feed,
  terms:
    'The public Polish ASR Leaderboard V2 Space declares MIT. Only published aggregates and system metadata are read. https://huggingface.co/spaces/michaljunczyk/pl-asr-leaderboard-v2/blob/main/README.md',
  headline:
    'Test-set word errors per 100 reference words, averaged equally across the 24 BIGOS V2 and PELCRA for BIGOS subsets after full normalization. Insertions can raise a rate above 100.',
  stats,
  chart: {
    title: 'Transcription price and word error rate',
    x: { key: 'priceMinute', label: 'List price per audio minute', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Word error rate', unit: '%', better: 'lower' },
    note: 'Prices cover one minute of audio. Only systems with a positive published rate appear.',
  },
  async fetch() {
    const [header, ciFile] = await Promise.all([fetchText(test + 'view_manifest.json'), fetchText(feed)]);
    const h = JSON.parse(header) as Manifest;
    const systems = new Set(h.systems);
    check(
      h.schema_version === 2 &&
        h.view === 'paper' &&
        h.split === 'test' &&
        h.ranking.statistic === 'corpus_macro' &&
        h.ranking.norm_type === 'all' &&
        h.ranking.bootstrap.confidence === 0.95 &&
        h.n_common_ids > 0 &&
        h.n_systems === systems.size &&
        systems.size === h.systems.length &&
        systems.size === h.ranking.n_ranked_systems &&
        systems.size > 0,
      'unexpected test scope or ranking rule',
    );
    const cis = index(tsv(ciFile), (r) => r.system);
    check(cis.size === systems.size, 'incomplete ranking');
    const [matrix, registry] = await Promise.all([
      fetchText(test + 'results_per_dataset.tsv'),
      fetchText(data + 'asr_systems_catalog.jsonl'),
    ]);
    const catalog = index(
      registry
        .trim()
        .split(/\r?\n/)
        .map((v) => JSON.parse(v) as System),
      (v) => v.codename,
    );
    const [entities, semantic] = await Promise.all([
      fetchText(test + 'eer_per_system.tsv'),
      fetchText(test + 'bertscore_per_system.tsv'),
    ]);
    const eer = index(tsv(entities), (x) => x.system);
    const bert = index(tsv(semantic), (x) => x.system);
    const [prices, speeds] = await Promise.all([
      fetchText(data + 'provider_pricing.yaml'),
      fetchText(data + 'provider_rtfx.yaml'),
    ]);
    const price = rates(prices, true),
      speed = rates(speeds, false);
    const bySystem = new Map<string, Row[]>();
    for (const r of tsv(matrix)) {
      check(
        systems.has(r.system) &&
          r.split === 'test' &&
          r.ref_type === 'orig' &&
          names.includes(r.norm_type) &&
          /^[\w.-]+$/.test(r.subset),
        'unexpected corpus row',
      );
      if (!bySystem.has(r.system)) bySystem.set(r.system, []);
      bySystem.get(r.system)!.push(r);
    }
    const out: LeaderboardRow[] = [];
    const parts: Record<string, BoardPart> = {};
    const references = new Map<string, string>();
    for (const id of systems) {
      const c = cis.get(id),
        d = catalog.get(id),
        b = bert.get(id),
        e = eer.get(id);
      check(
        c &&
          d &&
          b &&
          e &&
          c.metric === 'WER' &&
          c.bootstrap_method === 'corpus_macro_ratio_iid' &&
          Number(c.n_samples) === h.n_common_ids &&
          Number(b.n_samples) === h.n_common_ids &&
          Number(c.n_subsets) === 24,
        'missing or incompatible score for ' + id,
      );
      const score = number(c.mean, 'WER'),
        low = number(c.ci_lower, 'lower bound'),
        high = number(c.ci_upper, 'upper bound');
      check(low <= score && high >= score, 'invalid bounds for ' + id);
      const m: Record<string, number> = { samples: h.n_common_ids };
      for (const key of ['mean_utt_weighted', 'mean_utt_weighted_macro', 'median_corpus_wer', 'pooled_corpus_wer'])
        m[key] = number(c[key], key);
      const rows = bySystem.get(id) ?? [];
      const all = rows.filter((r) => r.norm_type === 'all');
      check(
        all.length === 24 && new Set(all.map((r) => r.subset)).size === 24,
        'incomplete subset scores for ' + id,
      );
      const total = (key: string) => all.reduce((sum, r) => sum + number(r[key], key), 0);
      m.wordErrors = total('sum_word_errors');
      m.referenceWords = total('sum_ref_words');
      m.charErrors = total('sum_char_errors');
      m.referenceChars = total('sum_ref_chars');
      check(Math.abs((100 * m.wordErrors) / m.referenceWords - m.pooled_corpus_wer) < 1e-7, 'pooled WER mismatch');
      for (const key of ['SER', 'MER', 'CER']) m[key.toLowerCase()] = total(key) / 24;
      for (const r of all) {
        const ref = [r.dataset, r.sum_ref_words, r.sum_ref_chars].join('/');
        if (!out.length) references.set(r.subset, ref);
        check(references.get(r.subset) === ref, 'inconsistent corpus coverage for ' + id);
        const part = 'wer_' + r.subset.replaceAll('-', '_');
        parts[part] = {
          name: r.subset,
          unit: '%',
          better: 'lower',
          group: r.dataset.includes('pelcra') ? 'PELCRA for BIGOS' : 'BIGOS V2',
        };
        m[part] = number(r.WER, 'corpus WER');
      }
      for (const name of names) {
        const set = rows.filter((x) => x.norm_type === name);
        check(
          set.length === 24 &&
            new Set(set.map((r) => r.subset)).size === 24 &&
            set.every((r) => references.has(r.subset)),
          'incomplete normalization for ' + id,
        );
        const mean =
          set.reduce((sum, r) => {
            const wer = number(r.WER, 'WER');
            check(
              Math.abs(wer - (100 * number(r.sum_word_errors, 'errors')) / number(r.sum_ref_words, 'words')) <
                1e-7,
              'WER count mismatch',
            );
            return sum + wer;
          }, 0) / 24;
        if (name === 'all') check(Math.abs(mean - score) < 1e-7, 'test WER mismatch for ' + id);
        else m['norm_' + name] = mean;
      }
      m.bertF1 = number(b.mean_bertscore, 'BERTScore');
      m.entityError = 100 * number(e.mean_eer, 'entity rate');
      m.entityLow = 100 * number(e.ci_lower, 'entity lower bound');
      m.entityHigh = 100 * number(e.ci_upper, 'entity upper bound');
      m.entityN = number(e.n_samples, 'entity samples');
      m.entities = number(e.total_entities, 'entities');
      m.missingEntities = number(e.missing_entities, 'missing entities');
      check(
        m.entityLow <= m.entityError &&
          m.entityError <= m.entityHigh &&
          m.entityN <= m.samples &&
          m.missingEntities <= m.entities,
        'invalid entity statistics for ' + id,
      );
      if (price.get(id)) m.priceMinute = price.get(id)!;
      if (speed.has(id)) m.rtfx = speed.get(id)!;
      if (typeof d.training_data_hours === 'number' && d.training_data_hours > 0)
        m.trainHours = d.training_data_hours;
      const [from, to] = h.measured.per_system[id] ?? [];
      const row: LeaderboardRow = { model: d.shortname || id, score, low, high, metrics: m };
      if (from && from === to && /^\d{4}-\d{2}-\d{2}$/.test(from)) row.date = from;
      if (d.license) row.license = d.license;
      if (typeof d.parameters_m === 'number' && d.parameters_m > 0) row.params = d.parameters_m / 1000;
      out.push(row);
    }
    check(
      Object.keys(parts).length === 24 && new Set(out.map((r) => r.model)).size === out.length,
      'colliding part or system names',
    );
    board.parts = parts;
    board.exactMetrics = [...Object.keys(parts), ...Object.keys(stats)];
    return out;
  },
};
export default board;
