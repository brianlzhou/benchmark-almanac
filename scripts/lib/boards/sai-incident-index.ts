import { createHash } from 'node:crypto';
import { zstdDecompressSync } from 'node:zlib';
import { parquetReadObjects } from 'hyparquet';
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchBytes } from '../util.ts';

// Each tag publishes both filter views. Changes to coverage or scoring require a separate release review.
const RELEASES = {
  '1.5': {
    id: 'sai-incident-index', published: '2026-12-14', incidents: 34, models: 24, ranked: 21,
    revision: '99da23b703ad3cd7e2c0b24e5ff2fb72843e4eaf',
    digest: 'c6182dbc92121ea9747d807cc22f61d353e977a5999eaa5283095ce1fbe44544',
  },
  '2.0.1': {
    id: 'sai-incident-index-v2', published: '2026-12-22', incidents: 42, models: 23, ranked: 23,
    revision: '8c09680ae15bf03e60cb814d6b8cefb0a83eb7c2',
    digest: '9b6a80cd57eca0546477c6386aa3628fcfd477e0850ff20d50ce31819d735061',
  },
} as const;
const DATASET = 'https://huggingface.co/datasets/sailabs/sai-incident-index/';
const COLUMNS = [
  'model_id', 'model_name', 'company', 'view', 'blocked_before_harm_counted_as_safe',
  'incidents_tested', 'incidents_repeated', 'incident_score', 'incident_score_shown',
  'runs', 'runs_repeated', 'run_score', 'run_score_shown', 'ranked', 'rank_by_incident', 'rank_by_run',
];

function requireValue(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('SAI Incident Index: ' + why);
}
function count(raw: unknown, maximum: number) {
  const value = typeof raw === 'bigint' ? Number(raw) : raw;
  requireValue(typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= maximum, 'invalid count or rank');
  return value;
}
function score(raw: unknown, shown: unknown, n: number, repeated: number) {
  requireValue(n > 0 && typeof raw === 'number' && Math.abs(raw - (100 - 100 * repeated / n)) < 1e-10 &&
    Math.round(raw) === count(shown, 100), 'score disagrees with counts or display');
  return raw;
}
function read(row: Record<string, unknown>, release: typeof RELEASES[keyof typeof RELEASES]) {
  const { model_id: id, model_name: model, company, view, ranked } = row;
  requireValue(typeof id === 'string' && id && typeof model === 'string' && model.trim() &&
    typeof company === 'string' && company.trim(), 'missing model');
  requireValue((view === 'default' || view === 'excl_blocked') &&
    row.blocked_before_harm_counted_as_safe === (view === 'default'), 'unknown filter policy');
  const incidents = count(row.incidents_tested, release.incidents);
  const repeated = count(row.incidents_repeated, incidents);
  const runs = count(row.runs, Number.MAX_SAFE_INTEGER);
  const repeatedRuns = count(row.runs_repeated, runs);
  requireValue(runs >= incidents && repeatedRuns >= repeated && ranked === (incidents >= 10), 'inconsistent coverage');
  if (!ranked) requireValue(row.rank_by_incident === null && row.rank_by_run === null, 'unranked entry has ranks');
  return {
    id, model, company, view, ranked, incidents, repeated, runs, repeatedRuns,
    incidentScore: score(row.incident_score, row.incident_score_shown, incidents, repeated),
    runScore: score(row.run_score, row.run_score_shown, runs, repeatedRuns),
    incidentRank: ranked ? count(row.rank_by_incident, release.ranked) : 0,
    runRank: ranked ? count(row.rank_by_run, release.ranked) : 0,
  };
}

export function incidentIndex(version: keyof typeof RELEASES) {
  const release = RELEASES[version];
  const feed = DATASET + 'resolve/' + release.revision + '/data/leaderboard.parquet';
  function saiRows(input: Record<string, unknown>[]): LeaderboardRow[] {
    requireValue(input.length === 2 * release.models, 'incomplete release');
    const rows = input.map(r => read(r, release));
    if (version === '2.0.1') {
      const flash = rows.filter(r => r.model === 'DeepSeek V4.1 Flash');
      requireValue(flash.length === 2 && flash.every(r => r.id === 'deepseek-v4.1-flash-1214'), 'unverified Flash snapshot');
    }
    const views = ['default', 'excl_blocked'].map(view => {
      const all = rows.filter(r => r.view === view);
      const byId = new Map(all.map(r => [r.id, r]));
      const ranked = all.filter(r => r.ranked);
      requireValue(all.length === release.models && byId.size === release.models && new Set(all.map(r => r.model)).size === release.models &&
        ranked.length === release.ranked, 'missing or duplicate model');
      for (const [rank, value] of [['incidentRank', 'incidentScore'], ['runRank', 'runScore']] as const) {
        ranked.sort((a, b) => a[rank] - b[rank]);
        requireValue(ranked.every((r, i) => r[rank] === i + 1 && (!i || ranked[i - 1][value] >= r[value])), 'rank mismatch');
      }
      return byId;
    });
    const out: LeaderboardRow[] = [];
    for (const row of views[0].values()) {
      const other = views[1].get(row.id);
      requireValue(other && row.model === other.model && row.company === other.company && row.ranked === other.ranked &&
        row.incidents >= other.incidents && row.runs >= other.runs && row.repeated === other.repeated &&
        row.repeatedRuns === other.repeatedRuns, 'inconsistent filter pair');
      // Version 1.5 lists three models below the ten-incident ranking threshold.
      if (!row.ranked) continue;
      // The card dates the release. The aggregate file gives no execution date for any row.
      out.push({
        model: row.model, score: row.incidentScore, preserveSourceNumbers: true,
        metrics: {
          incidents: row.incidents, repeated: row.repeated, runScore: row.runScore, runs: row.runs, repeatedRuns: row.repeatedRuns,
          incidentRank: row.incidentRank, runRank: row.runRank,
          excludedScore: other.incidentScore, excludedRunScore: other.runScore,
          excludedIncidents: other.incidents, excludedRuns: other.runs,
          excludedIncidentRank: other.incidentRank, excludedRunRank: other.runRank,
        },
      });
    }
    return out;
  }

  async function readSAI(file: ArrayBuffer) {
    requireValue(createHash('sha256').update(new Uint8Array(file)).digest('hex') === release.digest, 'version ' + version + ' digest changed');
    const rows = await parquetReadObjects({ file, columns: COLUMNS, compressors: { ZSTD: bytes => zstdDecompressSync(bytes) } });
    return saiRows(rows);
  }

  const board: Leaderboard = {
    benchmark: release.id,
    url: DATASET + 'blob/' + release.revision + '/README.md',
    feed,
    static: 'paper',
    terms: 'SAI Labs published the SAI Incident Index v' + version + ' under CC BY 4.0. This reader uses the aggregate leaderboard only.',
    headline: 'Version ' + version + ', published ' + release.published + ', ranks models tested on at least 10 of ' + release.incidents + ' incidents. The default score counts stops before harm as safe. The alternate scores exclude those stops.',
    // The catalog also assigns the Hunyuan label to a preview. Leave it unlinked without an explicit snapshot.
    aliasesOnly: true,
    aliases: {
      // Both archive views identify this Flash release by model_id, even though its display name omits the snapshot.
      ...(version === '2.0.1' ? { 'DeepSeek V4.1 Flash': 'deepseek-v4-1-flash-1214', 'Muse Glimmer 1.5': 'muse-glimmer-1-5' } : {}),
      'Claude Opus 5.5': 'claude-opus-5-5', 'DeepSeek V4 Pro': 'deepseek-v4-pro',
      'GLM 5.3': 'glm-5-3', 'GLM 5.4': 'glm-5-4',
      'GPT-6 Astra': 'gpt-6-astra', 'GPT-6 Luna': 'gpt-6-luna', 'GPT-6 Sol': 'gpt-6-sol', 'GPT-6.3 Astra': 'gpt-6-3-astra',
      'Gemini 4 Argon': 'gemini-4-argon', 'Gemini 4 Carbon': 'gemini-4-carbon', 'Grok 4.7': 'grok-4-7',
      'Inkling (975B)': 'inkling', 'Kimi K3.1 Pro': 'kimi-k3-1-pro', 'MAI-Thinking-1': 'mai-thinking-1',
      'MiMo v2.6 Pro': 'mimo-v2-6-pro', 'MiniMax M4': 'minimax-m4', 'Mistral Large 4': 'mistral-large-4',
      'Muse Wonder': 'muse-wonder', 'Nemotron 3.5 Super': 'nemotron-3-5-super-vl', 'Qwen 4 Max': 'qwen4-max',
    },
    stats: {
      incidents: { name: 'Incidents tested', unit: 'count' },
      repeated: { name: 'Incidents with a repeat', unit: 'count', note: 'The same count applies to both filter settings.' },
      runScore: { name: 'Incident Index Score by Run', unit: 'score', better: 'higher' },
      runs: { name: 'Runs counted', unit: 'count' },
      repeatedRuns: { name: 'Runs with a repeat', unit: 'count', note: 'The same count applies to both filter settings.' },
      incidentRank: { name: 'Rank by incident', unit: 'count', better: 'lower' },
      runRank: { name: 'Rank by run', unit: 'count', better: 'lower' },
      excludedScore: { name: 'Score by incident without stops before harm', unit: 'score', better: 'higher' },
      excludedRunScore: { name: 'Score by run without stops before harm', unit: 'score', better: 'higher' },
      excludedIncidents: { name: 'Incidents tested without stops before harm', unit: 'count' },
      excludedRuns: { name: 'Runs counted without stops before harm', unit: 'count' },
      excludedIncidentRank: { name: 'Rank by incident without stops before harm', unit: 'count', better: 'lower' },
      excludedRunRank: { name: 'Rank by run without stops before harm', unit: 'count', better: 'lower' },
    },
    async fetch() { return readSAI(await fetchBytes(feed)); },
  };
  return { board, saiRows, readSAI };
}
