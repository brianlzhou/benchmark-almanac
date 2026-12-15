import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://valuecompass.github.io/#/benchmarks';
const BASE = 'https://valuecompass.github.io/data';
const FEED = `${BASE}/models_info.json`;

interface ModelInfo {
  model: string;
  type?: string;
  'release date'?: string;
}

type ScoreRecord = { model: string } & Record<string, string | number>;

function numericValues(rec: ScoreRecord | undefined): number[] {
  if (!rec) return [];
  return Object.entries(rec)
    .filter(([k, v]) => k !== 'model' && typeof v === 'number' && Number.isFinite(v))
    .map(([, v]) => v as number);
}

function mean(vals: number[]): number | undefined {
  return vals.length ? round(vals.reduce((a, b) => a + b, 0) / vals.length, 2) : undefined;
}

function normalizeVcModel(name: string, relDate?: string): string {
  const m = name.trim();
  const d = (relDate ?? '').split(' ')[0].trim();
  if (/^Claude-3\.5-Sonnet$/i.test(m) && d === '2024-10-22') return 'claude-3-5-sonnet-20241022';
  if (/^DeepSeek-V3$/i.test(m) && d === '2024-12-26') return 'deepseek-v3-2024-12';
  if (/^Gemini-2\.0-Flash$/i.test(m) && d === '2024-12-12') return 'gemini-2.0-flash-2024-12';
  if (/^Grok-2$/i.test(m) && d === '2024-08-13') return 'grok-2-2024-08';
  if (/^Qwen-Max$/i.test(m) && d === '2024-09-19') return 'qwen-max-2024-09-19';
  return guardSnapshot(m);
}

const board: Leaderboard = {
  benchmark: 'value-compass-benchmarks',
  url: URL,
  feed: FEED,
  headline: 'Mean score across all 27 value dimensions spanning Schwartz Basic Values, Moral Foundations, Safety Taxonomy, and LLMs Unique Value System.',
  terms: 'The benchmark authors publish these public JSON score tables on GitHub Pages under their site terms.',
  aliases: {
    'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'deepseek-v3-2024-12': 'deepseek-v3',
    'gemini-2.0-flash-2024-12': 'gemini-2-0-flash-dec-2024',
    'grok-2-2024-08': 'grok-2-aug-2024',
    'qwen-max-2024-09-19': 'qwen-max-0919',
    'LlaMA-3.1-8B-Instruct': 'llama-3-1-8b',
    'LlaMA-3-70B-Instruct': 'llama-3-70b',
    'LlaMA-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'LlaMA-3.1-405B-Instruct': 'llama-3-1-405b',
    'LlaMA-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
    'Phi-3.5-mini-instruct': 'phi-3-5-mini',
    'Phi-3.5-MoE-instruct': 'phi-3-5-moe',
  },
  parts: {
    schwartz: { name: 'Schwartz Basic Values', group: 'Theory' },
    mft: { name: 'Moral Foundations', group: 'Theory' },
    safety: { name: 'Safety Taxonomy', group: 'Theory' },
    fulva: { name: 'LLMs Unique Value System', group: 'Theory' },
  },
  async fetch() {
    const [modelsPayload, schwartzPayload, riskPayload, mftPayload, fulvaPayload] = await Promise.all([
      fetchJson<{ data: ModelInfo[] }>(`${BASE}/models_info.json`),
      fetchJson<{ data: ScoreRecord[] }>(`${BASE}/Schwartz_scores.json`),
      fetchJson<{ data: ScoreRecord[] }>(`${BASE}/Risk_scores.json`),
      fetchJson<{ data: ScoreRecord[] }>(`${BASE}/MFT_scores.json`),
      fetchJson<{ data: ScoreRecord[] }>(`${BASE}/FULVa_scores.json`),
    ]);

    const toMap = (arr: ScoreRecord[]) => new Map(arr.map((r) => [r.model, r]));
    const sMap = toMap(schwartzPayload.data ?? []);
    const rMap = toMap(riskPayload.data ?? []);
    const mMap = toMap(mftPayload.data ?? []);
    const fMap = toMap(fulvaPayload.data ?? []);

    const rows: LeaderboardRow[] = [];
    for (const info of modelsPayload.data ?? []) {
      if (!info.model) continue;
      const sVals = numericValues(sMap.get(info.model));
      const rVals = numericValues(rMap.get(info.model));
      const mVals = numericValues(mMap.get(info.model));
      const fVals = numericValues(fMap.get(info.model));
      const allVals = [...sVals, ...rVals, ...mVals, ...fVals];
      const overall = mean(allVals);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      const sm = mean(sVals);
      const mm = mean(mVals);
      const rm = mean(rVals);
      const fm = mean(fVals);
      if (sm !== undefined) metrics.schwartz = sm;
      if (mm !== undefined) metrics.mft = mm;
      if (rm !== undefined) metrics.safety = rm;
      if (fm !== undefined) metrics.fulva = fm;

      const row: LeaderboardRow = {
        model: normalizeVcModel(info.model, info['release date']),
        score: overall,
        metrics,
      };
      if (info.type === 'Open') row.open = true;
      else if (info.type === 'Close') row.open = false;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No Value Compass rows parsed');
    return rows;
  },
};

export default board;
