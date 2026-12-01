// AIR-Bench 24.05 evaluates information retrieval models and retriever-reranker pipelines across multilingual QA
// and long-document tasks. The official Hugging Face evaluation dataset (AIR-Bench/eval_results) stores each
// submission's per-domain metrics under AIR-Bench_24.05/<retriever>/<reranker>/results_*.json.
// This importer reads the latest result file per (retriever, reranker) pair, using mean QA nDCG@10 as the
// headline score (matching the stored 0-to-1 scale) and Long-Doc Recall@10 when present.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const TREE = 'https://huggingface.co/api/datasets/AIR-Bench/eval_results/tree/main/AIR-Bench_24.05?recursive=true&expand=false&limit=1000';
const RAW = 'https://huggingface.co/datasets/AIR-Bench/eval_results/resolve/main/';

interface TreeItem {
  type: string;
  path: string;
}

interface EvalSection {
  config?: {
    retrieval_model?: string;
    reranking_model?: string;
    task?: string;
    metric?: string;
    timestamp?: string;
  };
  results?: { value?: number }[];
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

const board: Leaderboard = {
  benchmark: 'air-bench-retrieval-24-05',
  url: 'https://huggingface.co/spaces/AIR-Bench/leaderboard',
  feed: TREE,
  terms: 'The leaderboard Space and its Apache 2.0 code publish the result dataset. Results are credited to AIR-Bench.',
  headline: 'The board reports QA nDCG@10 and Long-Doc Recall@10 separately, so this is the mean QA nDCG@10 across evaluated domains.',
  parts: {
    longDoc: { name: 'Long-Doc', group: 'Task', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const items = await fetchJson<TreeItem[]>(TREE);
    // Group all timestamped results_*.json per (retriever, reranker) folder, newest first,
    // so an empty newer submission file (e.g. BM25/NoReranker 2025-10-17) falls back to the latest valid run.
    const byPair = new Map<string, string[]>();
    for (const item of items) {
      if (item.type !== 'file' || !item.path.endsWith('.json')) continue;
      const parts = item.path.split('/');
      if (parts.length < 4) continue;
      const pairKey = `${parts[1]}\t${parts[2]}`;
      const list = byPair.get(pairKey) ?? [];
      list.push(item.path);
      byPair.set(pairKey, list);
    }
    const pairLists = [...byPair.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, list]) => list.sort().reverse());
    if (pairLists.length < 100) throw new Error(`AIR-Bench 24.05 dataset incomplete (${pairLists.length} pairs)`);

    const rows = (
      await mapLimit(pairLists, 8, async (candidates): Promise<LeaderboardRow | null> => {
        for (const path of candidates) {
          const url = RAW + path.split('/').map(encodeURIComponent).join('/');
          // Fetch per-submission JSON directly so internal submission metadata doesn't flood field watch.
          const res = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
          if (!res.ok) throw new Error(`${res.status} ${url}`);
          const sections = (await res.json()) as EvalSection[];
          if (!Array.isArray(sections)) continue;
          const qa = sections.find((s) => s.config?.task === 'qa' && s.config?.metric === 'ndcg_at_10');
          const doc = sections.find((s) => s.config?.task === 'long-doc' && s.config?.metric === 'recall_at_10');
          const qaVals = (qa?.results ?? []).map((r) => r.value).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
          if (!qa || !qaVals.length) continue;
          const score = mean(qaVals);
          if (!Number.isFinite(score)) continue;
          const parts = path.split('/');
          const model = qa.config?.retrieval_model || parts[1];
          const harness = qa.config?.reranking_model || parts[2] || undefined;
          const date = qa.config?.timestamp?.slice(0, 10);
          const docVals = (doc?.results ?? []).map((r) => r.value).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
          const metrics: Record<string, number> = {};
          if (docVals.length) metrics.longDoc = mean(docVals);
          return {
            model,
            harness,
            score,
            ...(date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? { date } : {}),
            ...(Object.keys(metrics).length ? { metrics } : {}),
          };
        }
        return null;
      })
    ).filter((r): r is LeaderboardRow => r !== null);

    return checked(rows, 100);
  },
};

export default board;
