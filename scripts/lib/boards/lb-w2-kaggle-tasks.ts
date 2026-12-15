// Shared reader for Kaggle Benchmarks leaderboards whose headline comes from one named task or
// the unweighted mean across a fixed set of scored tasks (when Kaggle's "(Overall)" column is omitted or 0).
import type { BoardPart, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchJson } from '../util.ts';
import { KAGGLE_TERMS, kaggleFeed } from '../../leaderboards/kaggle-game-arena.ts';
import { checked } from './arxiv-span-tables.ts';

interface KaggleVal {
  value?: number;
  hasConfidenceInterval?: boolean;
  confidenceInterval?: number;
}

interface KaggleTaskResult {
  benchmarkTaskName?: string;
  result?: {
    hasNumericResult?: boolean;
    numericResult?: KaggleVal;
    numericResultNullable?: KaggleVal;
    evaluationDate?: string;
  };
}

interface KaggleRow {
  modelVersionName?: string;
  modelVersionSlug?: string;
  modelVersionConfigName?: string;
  agentName?: string;
  harnessName?: string;
  taskResults?: KaggleTaskResult[];
}

const UNDATED_FAMILY = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]?turbo)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]0[- ]?flash|gemini[- ]?2[.]5[- ]?(?:pro|flash)|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2|mistral[- ]?large[- ]?2)$/i;

const DEFAULT_KAGGLE_ALIASES: Record<string, string> = {
  'gemini-2.0-flash-001': 'gemini-2-0-flash-feb-2025',
  'Qwen 3 Next 80B Instruct': 'qwen3-next-80b-a3b-instruct',
};

function resolveKaggleName(r: KaggleRow): string {
  const slug = r.modelVersionSlug?.trim() || '';
  const name = r.modelVersionName?.trim() || slug;
  // Prefer dated/versioned slug when display name is an ambiguous undated family name.
  if (slug && UNDATED_FAMILY.test(name) && !UNDATED_FAMILY.test(slug)) {
    return slug;
  }
  return UNDATED_FAMILY.test(name) ? `${name} (snapshot unspecified)` : name;
}

function numericVal(tr: KaggleTaskResult | undefined): { value: number; ci?: number; date?: string } | undefined {
  const res = tr?.result;
  if (!res) return undefined;
  const n = res.numericResultNullable ?? (res.hasNumericResult ? res.numericResult : undefined);
  if (typeof n?.value !== 'number' || !Number.isFinite(n.value)) return undefined;
  const ci = n.hasConfidenceInterval && typeof n.confidenceInterval === 'number' && Number.isFinite(n.confidenceInterval) && n.confidenceInterval > 0
    ? n.confidenceInterval
    : undefined;
  return { value: n.value, ci, date: res.evaluationDate?.slice(0, 10) };
}

export interface KaggleTaskSpec {
  benchmark: string;
  owner: string;
  slug: string;
  /** Tasks averaged into the headline score (1 task for single-task boards, N tasks for complete-set mean). */
  tasks: { task: string; key: string; label: string }[];
  scale?: number;
  minRows?: number;
  headline?: string;
  aliases?: Record<string, string>;
}

export function kaggleTasksBoard(spec: KaggleTaskSpec): Leaderboard {
  const scale = spec.scale ?? 100;
  const url = `https://www.kaggle.com/benchmarks/${spec.owner}/${spec.slug}`;
  const feed = kaggleFeed(spec.owner, spec.slug);
  const parts: Record<string, BoardPart> | undefined = spec.tasks.length > 1
    ? Object.fromEntries(spec.tasks.map((t) => [t.key, { name: t.label, group: 'Task' }]))
    : undefined;

  return {
    benchmark: spec.benchmark,
    url,
    feed,
    terms: KAGGLE_TERMS,
    ...(spec.headline ? { headline: spec.headline } : {}),
    ...(parts ? { parts } : {}),
    aliases: { ...DEFAULT_KAGGLE_ALIASES, ...(spec.aliases ?? {}) },
    async fetch(): Promise<LeaderboardRow[]> {
      const data = await fetchJson<{ rows?: KaggleRow[] }>(feed);
      if (!Array.isArray(data.rows) || !data.rows.length) {
        throw new Error(`Kaggle benchmark ${spec.owner}/${spec.slug} returned no rows`);
      }
      const out: LeaderboardRow[] = [];
      for (const r of data.rows) {
        const model = resolveKaggleName(r);
        if (!model) continue;
        const vals: number[] = [];
        const metrics: Record<string, number> = {};
        let singleCi: number | undefined;
        let date: string | undefined;
        for (const t of spec.tasks) {
          const tr = r.taskResults?.find((x) => x.benchmarkTaskName === t.task);
          const got = numericVal(tr);
          if (!got) break;
          const scaled = Math.round(got.value * scale * 100) / 100;
          vals.push(got.value * scale);
          if (spec.tasks.length > 1) metrics[t.key] = scaled;
          else singleCi = got.ci !== undefined ? got.ci * scale : undefined;
          if (got.date && (!date || got.date > date)) date = got.date;
        }
        if (vals.length !== spec.tasks.length) continue;
        const score = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
        const harness = [r.agentName, r.harnessName].filter(Boolean).join(', ') || undefined;
        const row: LeaderboardRow = {
          model,
          score,
          ...(singleCi !== undefined ? { low: Math.round((score - singleCi) * 100) / 100, high: Math.round((score + singleCi) * 100) / 100 } : {}),
          ...(r.modelVersionConfigName ? { setting: r.modelVersionConfigName } : {}),
          ...(harness ? { harness } : {}),
          ...(date ? { date } : {}),
          ...(Object.keys(metrics).length ? { metrics } : {}),
        };
        out.push(row);
      }
      return checked(out, spec.minRows ?? 10);
    },
  };
}
