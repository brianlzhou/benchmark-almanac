// The official v2 file separates the full, no-loop and micro scores for every track.
// The public results table also gives December 2026 prices per hour of audio, not per clip.
import { createHash } from 'node:crypto';
import { fetchJson, fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';

const url = 'https://huggingface.co/datasets/schift-io/KoASRBench';
const feed = url + '/raw/main/KOASRBENCH_OFFICIAL_LEADERBOARD.json';
const tracks = {
  ko_callcenter: 'Call center', ko_conference: 'Conference', ko_cv15: 'Common Voice 15',
  ko_dialect_gyeongsang: 'Gyeongsang', ko_dialect_jeju: 'Jeju', ko_dialect_jeolla: 'Jeolla',
  ko_entity_address: 'Addresses', ko_entity_numbers: 'Numbers', ko_fleurs: 'FLEURS',
  ko_halluc_nonspeech: 'No speech', ko_halluc_tail_noise: 'Noise after speech',
  ko_kspon_clean: 'KsponSpeech clean', ko_lecture: 'Lecture', ko_medical_hospital_bench: 'Medical add-on',
  ko_noisy_multivenue_aec: 'Noise and echo cancellation', ko_wild_public_hearing: 'Public hearing',
};
const groups = {
  tracks_hybrid_noloop: 'Hybrid without repetition outliers',
  tracks_hybrid: 'Full hybrid',
  tracks_micro: 'Micro',
};
const pillars = {
  general_core_35pct: 'Core with hearing · full', general_core_35pct_noloop: 'Core with hearing · no loop',
  noisy_multivenue_aec_20pct: 'Noise and echo cancellation', entity_faithfulness_15pct: 'Names and numbers',
  hallucination_trap_15pct: 'Hallucination traps', dialect_pop_15pct: 'Dialects',
};
const parts: Record<string, BoardPart> = {};
for (const [key, name] of Object.entries(pillars)) parts[key] = { name, group: 'Published components', unit: '%', better: 'lower' };
for (const [mode, group] of Object.entries(groups)) {
  for (const [k, name] of Object.entries(tracks)) {
    // Two aggregate fields repeat these full-track figures in the feed.
    if (mode === 'tracks_hybrid' && k === 'ko_noisy_multivenue_aec') continue;
    parts[mode + '_' + k] = { name, group, unit: '%', better: 'lower' };
  }
}
type Scores = Record<string, number>;
type Entry = {
  model: string; rank: number; params: string; location: string; general_utterances: number; domain_addon_utterances: number;
  koasrbench_v2_4264: {
    benchmark_version: string; mode: string; weighted_total_100: number; weighted_total_100_noloop: number;
    micro_only_total_100: number; loop_outliers_excluded: number; nonspeech_hallucination_rate_pct: number;
    pillars_100: Scores; tracks_hybrid: Scores; tracks_hybrid_noloop: Scores; tracks_micro: Scores;
    domain_addons: { medical_hospital: number };
  };
  koasrbench_v2_4020_no_hearing: { weighted_total_100: number; weighted_total_100_noloop: number };
  raw_hybrid_cer_total_100: number;
  app_on_device_v2_noloop?: number;
};
interface File {
  benchmark: string; updated_at: string; weights: unknown; domain_addons_unmerged: string[];
  general_utterances: number; domain_addon_utterances: number; leaderboard: Entry[];
}
// The December 24 card identifies the 6.11% result as the December 13 release.
// Its JSON no longer contains that row or the separate 6.15% app result.
// https://github.com/brianlzhou/benchmark-almanac/blob/7e1e45dc038e524d736377d70aa57d3d1073b925/data/scores/rows/k.json#L7538
const original: LeaderboardRow = {
  model: 'Schift Voice', score: 6.11, params: 0.5,
  metrics: {
    fullCER: 6.13, microCER: 5.8, nonspeechRate: 0, excluded: 5, rawCER: 7.19, noHearing: 6.75,
    noHearingNoLoop: 6.69, appCER: 6.15, general_core_35pct: 5.9, general_core_35pct_noloop: 5.84,
    noisy_multivenue_aec_20pct: 4.53, entity_faithfulness_15pct: 3.72, hallucination_trap_15pct: 0,
    dialect_pop_15pct: 17.34, tracks_hybrid_noloop_ko_callcenter: 8.39, tracks_hybrid_noloop_ko_conference: 8.93,
    tracks_hybrid_noloop_ko_cv15: 4.45, tracks_hybrid_noloop_ko_dialect_gyeongsang: 23.29,
    tracks_hybrid_noloop_ko_dialect_jeju: 41.46, tracks_hybrid_noloop_ko_dialect_jeolla: 8.19,
    tracks_hybrid_noloop_ko_entity_address: 1.76, tracks_hybrid_noloop_ko_entity_numbers: 5.56,
    tracks_hybrid_noloop_ko_fleurs: 4.09, tracks_hybrid_noloop_ko_halluc_nonspeech: 0,
    tracks_hybrid_noloop_ko_halluc_tail_noise: 0.87, tracks_hybrid_noloop_ko_kspon_clean: 8.21,
    tracks_hybrid_noloop_ko_lecture: 9.55, tracks_hybrid_noloop_ko_medical_hospital_bench: 4.11,
    tracks_hybrid_noloop_ko_noisy_multivenue_aec: 4.67, tracks_hybrid_noloop_ko_wild_public_hearing: 4.08,
    tracks_hybrid_ko_callcenter: 8.49, tracks_hybrid_ko_conference: 8.4, tracks_hybrid_ko_cv15: 4.13,
    tracks_hybrid_ko_dialect_gyeongsang: 20.83, tracks_hybrid_ko_dialect_jeju: 41.87,
    tracks_hybrid_ko_dialect_jeolla: 7.45, tracks_hybrid_ko_entity_address: 1.58,
    tracks_hybrid_ko_entity_numbers: 5.85, tracks_hybrid_ko_fleurs: 3.76, tracks_hybrid_ko_halluc_nonspeech: 0,
    tracks_hybrid_ko_halluc_tail_noise: 0, tracks_hybrid_ko_kspon_clean: 8.82, tracks_hybrid_ko_lecture: 9.61,
    tracks_hybrid_ko_medical_hospital_bench: 3.37, tracks_hybrid_ko_wild_public_hearing: 3.4,
    tracks_micro_ko_callcenter: 8.31, tracks_micro_ko_conference: 8.02, tracks_micro_ko_cv15: 4.21,
    tracks_micro_ko_dialect_gyeongsang: 17.99, tracks_micro_ko_dialect_jeju: 40.34,
    tracks_micro_ko_dialect_jeolla: 6.77, tracks_micro_ko_entity_address: 1.6, tracks_micro_ko_entity_numbers: 5.83,
    tracks_micro_ko_fleurs: 3.82, tracks_micro_ko_halluc_nonspeech: 0, tracks_micro_ko_halluc_tail_noise: 0,
    tracks_micro_ko_kspon_clean: 8.07, tracks_micro_ko_lecture: 9.17, tracks_micro_ko_medical_hospital_bench: 3.19,
    tracks_micro_ko_noisy_multivenue_aec: 4.74, tracks_micro_ko_wild_public_hearing: 3.41, perHour: 0.1,
  },
};

function valid(n: number, max = 200) {
  if (!Number.isFinite(n) || n < 0 || n > max) throw new Error('Invalid KoASRBench number');
  return n;
}

export function parseKoASRBench(file: File, card: string): LeaderboardRow[] {
  if (!file.benchmark.startsWith('KoASRBench v2 (') || file.general_utterances !== 4264 || file.domain_addon_utterances !== 600 ||
      !Array.isArray(file.leaderboard) || file.leaderboard.length < 13) throw new Error('KoASRBench version or sample changed');
  const header = '모델|크기|배포 · 시간당 비용|종합 CER|Core+청문회 (35%)|소음·AEC (20%)|고유명사 (15%)|환각 함정 (15%)|소음 환각률|방언 (15%)|의료 (별도)';
  const tables = markdownTables(card).filter(t => t[0]?.join('|') === header);
  if (tables.length !== 1) throw new Error('KoASRBench results table changed');
  const [table] = tables;
  const periods = [...card.matchAll(/시간당 비용은 (\d{4}-\d{2}) 공개 API 단가 기준/g)];
  if (periods.length !== 1 || periods[0][1] !== '2026-12') throw new Error('KoASRBench price period changed');
  const printed = new Map<string, string[]>();
  for (const row of table.slice(1)) {
    if (!row[3] && row.slice(1).every(v => !v)) continue;
    const model = row[0] === 'Schift ASR (On-Device)' ? 'Schift ASR'
      : row[0] === 'Schift ASR SOTA (Paid Rollout)' ? 'Schift ASR SOTA' : row[0];
    if (!model || row.length !== 11 || printed.has(model)) throw new Error('KoASRBench invalid price table');
    printed.set(model, row);
  }
  const seen = new Set<string>();
  // Check the current table before adding the retired release.
  const rows: LeaderboardRow[] = file.leaderboard.map((r, index) => {
    const q = r.koasrbench_v2_4264;
    if (r.rank !== index + 1 || r.model === original.model || !r.model.trim() || seen.has(r.model) || r.general_utterances !== 4264 ||
        r.domain_addon_utterances !== 600 || q.benchmark_version !== 'v2' || q.mode !== 'itn_clean_hybrid_cer') throw new Error('KoASRBench identity changed');
    seen.add(r.model);
    const score = valid(q.weighted_total_100_noloop);

    const metrics: Scores = {
      fullCER: valid(q.weighted_total_100), microCER: valid(q.micro_only_total_100),
      nonspeechRate: valid(q.nonspeech_hallucination_rate_pct, 100), excluded: valid(q.loop_outliers_excluded, 4264),
      rawCER: valid(r.raw_hybrid_cer_total_100), noHearing: valid(r.koasrbench_v2_4020_no_hearing.weighted_total_100),
      noHearingNoLoop: valid(r.koasrbench_v2_4020_no_hearing.weighted_total_100_noloop),
    };
    if (!Number.isInteger(metrics.excluded)) throw new Error('Invalid KoASRBench exclusion count');
    for (const key of Object.keys(pillars)) metrics[key] = valid(q.pillars_100[key]);
    for (const mode of Object.keys(groups) as (keyof typeof groups)[]) {
      const data = q[mode];
      if (Object.keys(data).length !== Object.keys(tracks).length) throw new Error('KoASRBench track count changed');
      for (const k of Object.keys(tracks)) if (parts[mode + '_' + k]) metrics[mode + '_' + k] = valid(data[k]);
    }
    if (q.pillars_100.wild_public_hearing !== q.tracks_hybrid.ko_wild_public_hearing ||
        q.pillars_100.noisy_multivenue_aec_20pct !== q.tracks_hybrid.ko_noisy_multivenue_aec ||
        q.domain_addons.medical_hospital !== q.tracks_hybrid.ko_medical_hospital_bench) throw new Error('KoASRBench repeated figures disagree');
    const line = printed.get(r.model);
    if (!line || line[1] !== r.params) throw new Error('Missing or inconsistent KoASRBench model');
    if (r.app_on_device_v2_noloop !== undefined) throw new Error('Review the KoASRBench app result');
    const fields = [score, metrics.general_core_35pct_noloop, metrics.noisy_multivenue_aec_20pct,
      metrics.entity_faithfulness_15pct, metrics.hallucination_trap_15pct, metrics.nonspeechRate,
      metrics.dialect_pop_15pct, q.domain_addons.medical_hospital];
    if (fields.some((n, i) => line[i + 3] !== n.toFixed(i === 5 ? 1 : 2) + '%')) {
      throw new Error('KoASRBench card and JSON disagree for ' + r.model);
    }
    const rate = line[2];
    if (r.model === 'Schift ASR' || r.model === 'Schift ASR SOTA') {
      const paid = r.model === 'Schift ASR SOTA';
      if (r.params !== '~0.5B' || line[0] !== (paid ? 'Schift ASR SOTA (Paid Rollout)' : 'Schift ASR (On-Device)') ||
          rate !== (paid ? 'On-Device · Paid Rollout' : 'On-Device ($0.10/hr)')) throw new Error('Review Schift on-device terms');
      // Only the chart caption quotes a SOTA rate. Use the price column consistently.
      if (!paid) metrics.perHour = 0.10;
      metrics.approxParams = 0.5;
    } else if (r.model === 'Schift ASR Large') {
      if (r.params !== '—' || rate !== 'API / On-Prem') throw new Error('Review Schift Large terms');
    } else {
      if (rate !== 'Self-hosted') {
        const price = rate.replace(/^Open \((약 \$[\d.]+\/hr)\)$/, '$1').match(/^(약 )?\$(\d+\.\d+)\/hr$/);
        if (!price) throw new Error('Invalid KoASRBench hourly price');
        metrics[price[1] ? 'approxPerHour' : 'perHour'] = valid(Number(price[2]), Infinity);
      }
      if (r.params !== 'API' && !/^\d+(?:\.\d+)?B$/.test(r.params)) throw new Error('Invalid KoASRBench parameter count');
    }
    return { model: r.model, score, metrics, ...(/^\d/.test(r.params) && { params: Number.parseFloat(r.params) }) };
  });
  if (printed.size !== seen.size) throw new Error('KoASRBench tables disagree on models');
  if (rows.some((r, i) => i > 0 && r.score < rows[i - 1].score)) throw new Error('KoASRBench ranks disagree with scores');
  if (!['Schift ASR', 'Schift ASR Large', 'Schift ASR SOTA'].every(name => seen.has(name)))
    throw new Error('Review the KoASRBench Schift lineup');
  rows.push(structuredClone(original));
  return rows.sort((a, b) => a.score - b.score);
}

const lower = (name: string) => ({ name, better: 'lower' as const, unit: '%' });
const board: Leaderboard = {
  benchmark: 'koasrbench', url: url + '#results', feed,
  terms: 'Schift of Room821 publishes KoASRBench under CC BY 4.0. The Almanac reads the official v2 JSON and the price column in the dataset card.',
  headline: 'The ranking uses the weighted hybrid character error rate after excluding repetition outliers. The medical set is separate. The earlier Schift Voice result appears separately in the archive. Prices cover one hour of audio in December 2026.',
  parts,
  stats: {
    fullCER: lower('Full hybrid error'), microCER: lower('Micro error'), rawCER: lower('Raw hybrid error'),
    nonspeechRate: lower('Clips with text during silence'), excluded: { name: 'Repetition outliers excluded', unit: 'count' },
    noHearing: lower('Without hearing · full'), noHearingNoLoop: lower('Without hearing · no loop'),
    approxParams: { name: 'Approximate parameter count', unit: 'billions' },
    appCER: lower('On-device app · no loop'), perHour: { name: 'Price per audio hour', unit: 'usd', better: 'lower' },
    approxPerHour: { name: 'Approximate price per audio hour', unit: 'usd', better: 'lower' },
  },
  async fetch() {
    const data = await fetchJson<File>(feed);
    const rows = parseKoASRBench(data, await fetchText(url + '/raw/main/README.md'));
    // The publisher can replace a release without reducing the number of rows.
    const scope = [data.benchmark, data.updated_at, data.weights, data.domain_addons_unmerged];
    const digest = createHash('sha256').update(JSON.stringify([scope, data.leaderboard.map(r => r.location), rows])).digest('hex');
    if (digest !== 'b78e81e175323a430bac68f0e02f2727f9242cba601e60ac2e9e9dacce18035a')
      throw new Error('Review changes to the December 24 KoASRBench scores, scope or prices');
    return rows;
  },
};
export default board;
