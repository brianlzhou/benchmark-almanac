// The official v2 file separates the full, no-loop and micro scores for every track.
// The public results table also gives December 2026 prices per hour of audio, not per clip.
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
  model: string; rank: number; params: string; general_utterances: number; domain_addon_utterances: number;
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
  benchmark: string; general_utterances: number; domain_addon_utterances: number; leaderboard: Entry[];
}
function valid(n: number, max = 200) {
  if (!Number.isFinite(n) || n < 0 || n > max) throw new Error('Invalid KoASRBench number');
  return n;
}

export function parseKoASRBench(file: File, card: string): LeaderboardRow[] {
  if (!file.benchmark.startsWith('KoASRBench v2 (') || file.general_utterances !== 4264 || file.domain_addon_utterances !== 600 ||
      !Array.isArray(file.leaderboard) || file.leaderboard.length < 11) throw new Error('KoASRBench version or sample changed');
  const table = markdownTables(card).find(t => t[0]?.slice(0, 4).join('|') === '모델|크기|시간당 비용|종합 CER');
  if (!table || !card.includes('2026-12 공개 API')) throw new Error('KoASRBench price period changed');
  const printed = new Map<string, string[]>();
  for (const row of table.slice(1)) {
    if (!row[3] && row.slice(1).every(v => !v)) continue;
    const model = row[0].split(' (App:')[0];
    if (!model || row.length !== 11 || printed.has(model)) throw new Error('KoASRBench invalid price table');
    printed.set(model, row);
  }
  const seen = new Set<string>();
  // In the first v2 release, the rank integers for Schift and Cohere are reversed.
  // Join by model and use the published no-loop error, cross-checked against the card.
  const ranks = file.leaderboard.map(r => r.rank).sort((a, b) => a - b);
  if (ranks.some((r, i) => r !== i + 1)) throw new Error('KoASRBench rank is missing or repeated');
  const rows = file.leaderboard.map(r => {
    const q = r.koasrbench_v2_4264;
    if (!r.model.trim() || seen.has(r.model) || r.general_utterances !== 4264 ||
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
    if (r.app_on_device_v2_noloop !== undefined) metrics.appCER = valid(r.app_on_device_v2_noloop);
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
    const app = line[0].match(/ \(App: (\d+\.\d+)%\)$/);
    if ((app ? Number(app[1]) : undefined) !== r.app_on_device_v2_noloop) throw new Error('KoASRBench app figure changed');
    const fields = [score, metrics.general_core_35pct_noloop, metrics.noisy_multivenue_aec_20pct,
      metrics.entity_faithfulness_15pct, metrics.hallucination_trap_15pct, metrics.nonspeechRate,
      metrics.dialect_pop_15pct, q.domain_addons.medical_hospital];
    if (fields.some((n, i) => line[i + 3] !== n.toFixed(i === 5 ? 1 : 2) + '%')) {
      throw new Error('KoASRBench card and JSON disagree for ' + r.model);
    }
    const rate = line[2];
    if (rate !== 'Self-hosted') {
      const price = rate.match(/^(?:Open \()?((?:약 )?)\$([\d.]+)\/hr\)?$/);
      if (!price) throw new Error('Invalid KoASRBench hourly price');
      metrics[price[1] ? 'approxPerHour' : 'perHour'] = valid(Number(price[2]), Infinity);
    }
    if (r.params !== 'API' && !/^\d+(?:\.\d+)?B$/.test(r.params)) throw new Error('Invalid KoASRBench parameter count');
    return { model: r.model, score, metrics, params: r.params === 'API' ? undefined : Number.parseFloat(r.params) };
  });
  if (printed.size !== seen.size) throw new Error('KoASRBench tables disagree on models');
  return rows.sort((a, b) => a.score - b.score);
}

const lower = (name: string) => ({ name, better: 'lower' as const, unit: '%' });
const board: Leaderboard = {
  benchmark: 'koasrbench', url: url + '#results', feed,
  terms: 'Schift of Room821 publishes KoASRBench under CC BY 4.0. The Almanac reads the official v2 JSON and the price column in the dataset card.',
  headline: 'The ranking uses the weighted hybrid character error rate after excluding repetition outliers. The medical set is separate. Prices refer to one hour of audio in December 2026.',
  parts,
  stats: {
    fullCER: lower('Full hybrid error'), microCER: lower('Micro error'), rawCER: lower('Raw hybrid error'),
    nonspeechRate: lower('Clips with text during silence'), excluded: { name: 'Repetition outliers excluded', unit: 'count' },
    noHearing: lower('Without hearing · full'), noHearingNoLoop: lower('Without hearing · no loop'),
    appCER: lower('On-device app · no loop'), perHour: { name: 'Price per audio hour', unit: 'usd', better: 'lower' },
    approxPerHour: { name: 'Approximate price per audio hour', unit: 'usd', better: 'lower' },
  },
  async fetch() {
    const data = await fetchJson<File>(feed);
    return parseKoASRBench(data, await fetchText(url + '/raw/main/README.md'));
  },
};
export default board;
