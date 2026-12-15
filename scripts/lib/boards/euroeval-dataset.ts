// Shared reader for single-dataset EuroEval leaderboard CSVs (euroeval.com/leaderboards-csv/<lang>_generative.csv).
// Each dataset cell holds one or two "score ± ci" pairs (primary metric first, optional secondary metric after " / ").
// Validation-only rows marked "(... val)" are skipped so only test-set runs are scored.
import type { BoardStat, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText, parseCsv } from '../util.ts';
import { text } from '../html.ts';

export const EUROEVAL_TERMS =
  'EuroEval publishes its code under MIT and public leaderboard CSVs at euroeval.com/leaderboards-csv/, allowed by euroeval.com/robots.txt. The almanac credits EuroEval and links the dataset page.';

export const EUROEVAL_ALIASES: Record<string, string> = {
  'Qwen/Qwen3.6-27B-FP8': 'qwen3-6-27b',
  'Qwen/Qwen3.5-35B-A3B-FP8': 'qwen3-5-35b-a3b',
  'mistralai/Mistral-Large-3-675B-Instruct-2512': 'mistral-large-3',
  'mistralai/Mistral-Small-4-119B-2603': 'mistral-small-4',
  'mistralai/Mistral-Small-3.1-24B-Instruct-2503': 'mistral-small-3-1',
  'mistralai/Mistral-Small-3.2-24B-Instruct-2506': 'mistral-small-3-2',
  'mistralai/Ministral-3-8B-Instruct-2512': 'ministral-3-8b-instruct',
  'nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B-BF16': 'nemotron-3-nano-30b-a3b',
  'nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B-FP8': 'nemotron-3-nano-30b-a3b',
  'nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B-Base-BF16': 'nemotron-3-nano-30b-a3b-base',
  'nvidia/NVIDIA-Nemotron-3-Nano-4B-BF16': 'nemotron-3-nano-4b',
  'nvidia/NVIDIA-Nemotron-3-Nano-4B-FP8': 'nemotron-3-nano-4b',
};

const csvCache = new Map<string, Promise<Record<string, string>[]>>();

function loadLanguageCsv(feed: string): Promise<Record<string, string>[]> {
  let pending = csvCache.get(feed);
  if (!pending) {
    pending = fetchText(feed).then((csv) => {
      const start = csv.indexOf('Rank,Model,');
      if (start < 0) throw new Error(`Missing EuroEval CSV headers in ${feed}`);
      return parseCsv(csv.slice(start));
    });
    csvCache.set(feed, pending);
  }
  return pending;
}

export interface EuroEvalDatasetConfig {
  benchmark: string;
  language: string;
  column: string;
  anchor?: string;
  host?: string;
  /** Which pair in "primary ± ci / secondary ± ci" to use as the headline score: 0 (default) or 1. */
  pairIndex?: 0 | 1;
  otherStat?: { key: string; stat: BoardStat };
  minRows?: number;
}

export function euroEvalDatasetBoard(cfg: EuroEvalDatasetConfig): Leaderboard {
  const feed = `https://euroeval.com/leaderboards-csv/${cfg.language}_generative.csv`;
  const url = `https://euroeval.com/leaderboards/${cfg.language}`;
  const stats: Record<string, BoardStat> = {
    scored: { name: 'Scored items', unit: 'count' },
    ...(cfg.otherStat ? { [cfg.otherStat.key]: cfg.otherStat.stat } : {}),
  };
  return {
    benchmark: cfg.benchmark,
    ...(cfg.host !== undefined ? { host: cfg.host } : { host: 'EuroEval' }),
    url,
    feed,
    terms: EUROEVAL_TERMS,
    aliases: EUROEVAL_ALIASES,
    stats,
    async fetch(): Promise<LeaderboardRow[]> {
      const records = await loadLanguageCsv(feed);
      const colKey = Object.keys(records[0] ?? {}).find((k) => text(k) === cfg.column);
      if (!colKey) throw new Error(`Missing EuroEval column ${cfg.column} in ${feed}`);
      const scoredKey = `${cfg.column}_scored`;
      const rows: LeaderboardRow[] = [];
      for (const r of records) {
        const rawCell = r[colKey]?.trim();
        if (!rawCell || rawCell === '-') continue;
        const label = text(r.Model);
        if (!label || /\([^)]*\bval\)$/.test(label)) continue;
        const parts = rawCell.split('/').map((s) => s.trim());
        const parsed = parts.map((p) => {
          const m = p.match(/^(-?[\d.]+)\s*±\s*([\d.]+)$/);
          if (!m) throw new Error(`Malformed EuroEval score for ${cfg.column}: ${rawCell}`);
          return [Number(m[1]), Number(m[2])] as const;
        });
        const idx = cfg.pairIndex ?? 0;
        const main = parsed[idx];
        if (!main) throw new Error(`Missing score pair ${idx} for ${cfg.column}: ${rawCell}`);
        const [score, width] = main;
        const other = parsed[idx === 0 ? 1 : 0];
        const mName = label.match(/^([^#(]+?)(?:#([^ (]+))?(?: \(([^)]+)\))?$/);
        if (!mName) throw new Error(`Unexpected EuroEval model label: ${label}`);
        const [, model, effort, config] = mName;
        const metrics: Record<string, number> = {};
        if (other && cfg.otherStat) metrics[cfg.otherStat.key] = other[0];
        const scored = Number(r[scoredKey]);
        if (Number.isFinite(scored) && scored > 0) metrics.scored = scored;
        const params = Number(r.Parameters);
        rows.push({
          model: model.trim(),
          setting: [effort, config].filter(Boolean).join(', ') || undefined,
          score,
          ...(width > 0 ? { low: score - width, high: score + width } : {}),
          open: r.Open === '✓' ? true : r.Open === '✗' ? false : undefined,
          params: Number.isFinite(params) && params > 0 ? params / 1e9 : undefined,
          link: r.Model.match(/href=['"]([^'"]+)/)?.[1],
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
      if (rows.length < (cfg.minRows ?? 50)) throw new Error(`Expected at least ${cfg.minRows ?? 50} EuroEval rows for ${cfg.column}, got ${rows.length}`);
      return rows;
    },
  };
}
