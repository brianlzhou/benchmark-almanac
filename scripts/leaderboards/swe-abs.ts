import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, isoDate } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://openagenteval.github.io/SWE-ABS';
const FEED = 'https://openagenteval.github.io/SWE-ABS/swe_abs_data.json';

interface SweAbsEntry {
  date: string;
  model: string;
  modelKey?: string;
  orig: number;
  sweAbs: number;
  drop: number;
  oldCount?: number;
  newCount?: number;
}

interface SweAbsData {
  data: SweAbsEntry[];
}

function parseSweAbsModel(raw: string): {
  model: string;
  harness?: string;
  setting?: string;
  models?: string[];
} {
  const s = raw.trim();
  const underscore = s.match(/^([A-Za-z0-9.-]+)_(claude-4-sonnet-\d{8})$/i);
  if (underscore) {
    return { harness: underscore[1], model: 'Claude Sonnet 4' };
  }

  const plusParts = s.split(/\s+\+\s+/).map((p) => p.trim()).filter(Boolean);
  if (plusParts.length >= 3) {
    const harness = plusParts[0];
    const models = plusParts.slice(1).map((m) => guardSnapshot(m));
    return { harness, model: models.join(' + '), models };
  }
  if (plusParts.length === 2) {
    const harness = plusParts[0];
    let modelPart = plusParts[1];
    let setting: string | undefined;

    if (/\(high reasoning\)/i.test(modelPart)) {
      setting = 'high';
      modelPart = modelPart.replace(/\s*\(high reasoning\)/i, '').trim();
    } else if (/\bmedium\b/i.test(modelPart)) {
      setting = 'medium';
      modelPart = modelPart.replace(/\s*\bmedium\b/i, '').trim();
    }
    // Strip trailing checkpoint date parens like (2025-11-18), (20251101)
    modelPart = modelPart.replace(/\s*\(\d{4}-?\d{2}-?\d{2}\)\s*$/g, '').trim();
    return { harness, model: guardSnapshot(modelPart), setting };
  }
  return { model: s };
}

const board: Leaderboard = {
  benchmark: 'swe-abs',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public JSON leaderboard on GitHub Pages under their repository and site terms.',
  reference: ['mini-SWE-agent'],
  harnesses: 'system',
  aliases: {
    'Claude 4.5 Opus': 'claude-opus-4-5',
    'Claude 4.5 Sonnet': 'claude-sonnet-4-5',
    'Claude 4 Opus': 'claude-opus-4',
    'Claude 4 Sonnet': 'claude-sonnet-4',
    'Gemini 3 Pro Preview': 'gemini-3-pro',
    'GPT-5-2': 'gpt-5-2',
    'GPT-5-2 Codex': 'gpt-5-2-codex',
  },
  stats: {
    orig: { name: 'Original SWE-bench Verified', unit: '%', better: 'higher' },
    drop: { name: 'Score Drop', unit: '%', better: 'lower' },
    solved: { name: 'Instances Solved', unit: 'count', better: 'higher' },
  },
  async fetch() {
    const payload = await fetchJson<SweAbsData>(FEED);
    const rows: LeaderboardRow[] = [];

    for (const r of payload.data ?? []) {
      if (!r.model || typeof r.sweAbs !== 'number') continue;
      const parsed = parseSweAbsModel(r.model);
      const metrics: Record<string, number> = {};
      if (typeof r.orig === 'number') metrics.orig = r.orig;
      if (typeof r.drop === 'number') metrics.drop = r.drop;
      if (typeof r.newCount === 'number') metrics.solved = r.newCount;

      const row: LeaderboardRow = {
        model: parsed.model,
        score: r.sweAbs,
        metrics,
      };
      const miniVer = r.modelKey?.match(/_(mini-v\d+\.\d+\.\d+)_/i)?.[1];
      const setting = [parsed.setting, miniVer].filter(Boolean).join(', ');
      if (parsed.harness) row.harness = parsed.harness;
      if (setting) row.setting = setting;
      if (parsed.models) row.models = parsed.models;
      const date = isoDate(r.date);
      if (date) row.date = date;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No SWE-ABS rows parsed');
    return rows;
  },
};

export default board;
