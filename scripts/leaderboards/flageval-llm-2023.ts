// FlagEval LLM Leaderboard (Beijing Academy of Artificial Intelligence).
// Reads the live public NLP/CHAT JSON ranking feed on flageval.baai.ac.cn for the latest published period
// discovered via /api/metadata/periods?domain=NLP&published=true&v=2412 (currently period 2509, 34 models).
// Headline score is the overall capability score (0 to 100, higher is better), with scoreWithoutSv in stats.
// Uses the feed's version field when it identifies a specific dated snapshot (e.g. Deepseek-R1-0528, Kimi-k2-0905).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://flageval.baai.ac.cn/#/leaderboard';
const PERIODS = 'https://flageval.baai.ac.cn/api/metadata/periods?domain=NLP&published=true&v=2412';
const FEED_BASE = 'https://flageval.baai.ac.cn/api/trending/domains/nlp/kinds/CHAT';

interface PeriodItem {
  period?: string;
}

interface FlagEvalEntry {
  name?: string;
  version?: string;
  organization?: string;
  opensource?: boolean;
  period?: string;
  score?: number;
  scoreWithoutSv?: number;
  capabilityScores?: { capability: string; score: number }[];
}

function periodToDate(p: string): string | undefined {
  if (!/^\d{4}$/.test(p)) return undefined;
  const year = 2000 + Number(p.slice(0, 2));
  const month = Number(p.slice(2, 4));
  if (month < 1 || month > 12) return undefined;
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}

function normalizeModel(name: string, version: string | undefined): { model: string; setting?: string } {
  let raw = name.trim();
  const ver = version?.trim() ?? '';
  let setting: string | undefined;

  const paren = raw.match(/\s*\((high|low|medium|xhigh|max|thinking|no thinking)\)\s*$/i);
  if (paren) {
    setting = paren[1].toLowerCase();
    raw = raw.slice(0, paren.index).trim();
  }

  // Prefer the version string when it carries a dated snapshot or concrete model ID missing from the display name
  if (ver && /(?:0\d{3}|202\d{4}|25\d{2}|v3-0324|r1-0528|k2-0905)/i.test(ver)) {
    const cleanVer = ver.replace(/\s*\((?:thinking|no thinking)\)\s*$/i, '').trim();
    if (/-thinking$/i.test(cleanVer) && !setting) {
      setting = 'thinking';
      raw = cleanVer.replace(/-thinking$/i, '');
    } else {
      raw = cleanVer;
    }
  } else if (/-Think$/i.test(raw) && !setting) {
    setting = 'thinking';
    raw = raw.replace(/-Think$/i, '');
  }

  // Keep undated ambiguous families unlisted when neither name nor version identifies a snapshot
  if (/^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]turbo)?|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]5[- ]?pro|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1))$/i.test(raw)) {
    raw = `${raw} (snapshot unspecified)`;
  }

  return { model: raw, setting };
}

const board: Leaderboard = {
  benchmark: 'flageval-llm-2023',
  url: PAGE,
  feed: `${FEED_BASE}?source=all&kind=CHAT&capabilityDim=subjective&language=all&period=<newest>`,
  terms: 'The official FlagEval NLP ranking feed is public. The site does not state separate score reuse terms and results are credited to FlagEval.',
  stats: {
    scoreWithoutSv: { name: 'Score excluding ethics and safety', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const periods = await fetchJson<PeriodItem[]>(PERIODS);
    const latest = periods
      .map((p) => p.period?.trim())
      .filter((p): p is string => !!p && /^\d{4}$/.test(p))
      .sort()
      .at(-1);
    if (!latest) throw new Error('FlagEval NLP periods list empty');
    const url = `${FEED_BASE}?source=all&kind=CHAT&capabilityDim=subjective&language=all&period=${encodeURIComponent(latest)}`;
    const data = await fetchJson<{ results?: FlagEvalEntry[] }>(url);
    const results = data.results ?? [];
    if (results.length < 15) throw new Error(`FlagEval NLP (${latest}): expected at least 15 rows, got ${results.length}`);
    const date = periodToDate(latest);
    const rows: LeaderboardRow[] = [];
    for (const r of results) {
      if (!r.name?.trim() || typeof r.score !== 'number' || !Number.isFinite(r.score)) continue;
      const { model, setting } = normalizeModel(r.name, r.version);
      const metrics: Record<string, number> = {};
      if (typeof r.scoreWithoutSv === 'number' && Number.isFinite(r.scoreWithoutSv)) {
        metrics.scoreWithoutSv = Number(r.scoreWithoutSv.toFixed(2));
      }
      for (const item of r.capabilityScores ?? []) {
        const key = 'capability:' + item.capability;
        if (key in metrics || !/^[A-Z]+$/.test(item.capability) || !Number.isFinite(item.score)) {
          throw new Error('Unexpected FlagEval capability score');
        }
        metrics[key] = item.score;
      }
      rows.push({
        model,
        score: Number(r.score.toFixed(2)),
        ...(setting ? { setting } : {}),
        ...(typeof r.opensource === 'boolean' ? { open: r.opensource } : {}),
        ...(date ? { date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    for (const key of new Set(rows.flatMap(row => Object.keys(row.metrics ?? {})))) {
      if (!key.startsWith('capability:')) continue;
      const allZero = rows.every(row => row.metrics?.[key] === 0);
      board.stats![key] = {
        name: 'Capability ' + key.slice('capability:'.length), unit: 'score',
        note: allZero ? 'The feed gives zero for every model in this period. It does not say whether the capability was evaluated.'
          : 'Publisher capability code and score for period ' + latest + '.',
      };
    }
    return rows;
  },
};

export default board;
