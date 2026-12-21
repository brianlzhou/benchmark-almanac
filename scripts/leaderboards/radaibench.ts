import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

// Mark Bekhit, RadAIBench v2026.12.21 (CC BY 4.0). The fixed aggregate and
// the separate measure tables must move together when a new release is reviewed.
const revision = '625531a6ad2b466523748462165093cd42952bec';
const feed = 'https://raw.githubusercontent.com/markbekhit/radaibench-results/' + revision + '/data/aggregate-leaderboard-2026-12-21.json';
const sha256 = '36fde929c726a0678042bd1ba58f703cd167a419f08de2991f2f030ab94b160a';
const tracks = {
  xray_msk_fracture: 100, xray_chest_multi: 120, mri_lumbar_spider: 30,
  mri_knee_skm_tea: 36, ct_chest_rate: 30, ct_abdomen_merlin: 40,
};
const models = new Map([
  ['gpt-6.3-astra', 'GPT-6.3 Astra (High)'],
  ['gpt-6.2-astra', 'GPT-6.2 Astra (High)'],
  ['gpt-6.2-sol', 'GPT-6.2 Sol (High)'],
  ['claude-fable-5-2', 'Claude Fable 5.2 (High)'],
  ['gemini-4-neon', 'Gemini 4 Neon (High)'],
  ['claude-opus-5-5', 'Claude Opus 5.5 (High)'],
  ['claude-sonnet-5-5', 'Claude Sonnet 5.5 (High)'],
  ['google/medgemma-2-26B-A4B-it', 'MedGemma 2 26B MoE (Thinking)'],
]);

type ImagingRow = {
  model_name: string; display_name: string; overall_auc: number; tracks_completed: number;
} & Record<keyof typeof tracks, number>;
type Entry = {
  model_name: string; display_name: string; cases_total: number; cases_valid: number;
  manifest_sha256: string; metrics: { macro_roc_auc: number };
};
type Release = {
  release_version: string;
  overall_imaging: { active_tracks: { id: string }[]; rows: ImagingRow[] };
  tracks: { track: { id: string }; entries: Entry[] }[];
};

const auc = (value: number) => Number.isFinite(value) && value >= 0 && value <= 1;

export function imagingRows(release: Release): LeaderboardRow[] {
  const imaging = release?.overall_imaging;
  const ids = Object.keys(tracks) as (keyof typeof tracks)[];
  if (release?.release_version !== '2026.12.21' || !Array.isArray(imaging?.rows) || imaging.rows.length !== models.size ||
      !Array.isArray(imaging.active_tracks) || imaging.active_tracks.length !== ids.length || !Array.isArray(release.tracks))
    throw new Error('RadAIBench: expected the eight-model, six-track imaging release');

  const rows = new Map(imaging.rows.map(row => [row?.model_name, row]));
  if (rows.size !== models.size) throw new Error('RadAIBench: duplicate model');
  for (const [model, row] of rows) {
    if (!models.has(model) || row.display_name !== models.get(model) || row.tracks_completed !== ids.length || !auc(row.overall_auc))
      throw new Error('RadAIBench: unexpected model, effort, completion count or overall AUC');
  }
  for (const id of ids) {
    const matches = release.tracks.filter(t => t?.track?.id === id);
    const entries = matches[0]?.entries;
    if (matches.length !== 1 || !imaging.active_tracks.some(t => t?.id === id) ||
        !Array.isArray(entries) || entries.length !== models.size || new Set(entries.map(e => e?.model_name)).size !== models.size)
      throw new Error('RadAIBench: incomplete or duplicate imaging track ' + id);
    for (const entry of entries) {
      const row = rows.get(entry?.model_name);
      if (!row || row.display_name !== entry.display_name || entry.cases_total !== tracks[id] || entry.cases_valid !== tracks[id] ||
          !/^[a-f0-9]{64}$/.test(entry.manifest_sha256) || entry.manifest_sha256 !== entries[0].manifest_sha256 ||
          !auc(row[id]) || row[id] !== entry.metrics?.macro_roc_auc)
        throw new Error('RadAIBench: model, split or AUC mismatch for ' + id);
    }
  }

  // Read the published AUC directly. Rounded track values can give a different last digit.
  return imaging.rows.map(row => ({
    model: row.model_name, setting: row.display_name.endsWith('(Thinking)') ? 'Thinking' : 'High',
    score: row.overall_auc, preserveSourceNumbers: true,
  }));
}

export default {
  benchmark: 'radaibench',
  url: 'https://github.com/markbekhit/radaibench-results/blob/' + revision + '/README.md#overall-imaging-discrimination-6-tracks-high-reasoning-effort',
  feed,
  static: 'paper',
  terms: 'Mark Bekhit publishes the RadAIBench v2026.12.21 aggregate results under CC BY 4.0.',
  headline: 'RadAIBench v2026.12.21 gives six imaging tracks equal weight across 356 scans. It reports no overall ROC AUC confidence interval.',
  async fetch() {
    const body = await fetchText(feed, { redirect: 'error', credentials: 'omit' });
    if (createHash('sha256').update(body).digest('hex') !== sha256)
      throw new Error('RadAIBench: pinned aggregate changed');
    return imagingRows(JSON.parse(body));
  },
} satisfies Leaderboard;
