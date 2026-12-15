// RAR-b (Reasoning as Retrieval Benchmark) evaluates retrieval and embedding models on 17 reasoning-intensive retrieval tasks on MTEB.
// Reads the official MTEB backend scores API for RAR-b, scaling Mean(Task) to MTEB's displayed 0-to-100 score.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { round } from '../lib/boards/lb-w3-hf-util.ts';

const URL = 'https://huggingface.co/spaces/mteb/leaderboard?task=retrieval&language=rar-b';
const FEED = 'https://mteb-leaderboard-backend.hf.space/v1/benchmarks/RAR-b/scores';

interface MtebRow {
  model: {
    name: string;
    url?: string | null;
    openWeights?: boolean | null;
    license?: string | null;
    activeParamsB?: number | null;
    totalParamsB?: number | null;
    embeddingDim?: number | null;
    maxTokens?: number | null;
    zeroShotPct?: number | null;
  };
  meanTask: number | null;
  zeroShotPct?: number | null;
  activeParamsB?: number | null;
  totalParamsB?: number | null;
  embeddingDim?: number | null;
  maxTokens?: number | null;
  scoresByTask?: Record<string, number | null>;
}
interface Payload {
  benchmarkName: string;
  tasks: string[];
  rows: MtebRow[];
}

const board: Leaderboard = {
  benchmark: 'rar-b',
  host: 'MTEB',
  url: URL,
  feed: FEED,
  terms: 'MTEB publishes its leaderboard results under CC0 1.0, and the public API permits automated reading.',
  parts: {},
  stats: {
    zeroShotPct: { name: 'Zero-shot percentage', unit: '%', better: 'higher' },
    embeddingDim: { name: 'Embedding dimensions', unit: 'count' },
    maxTokens: { name: 'Maximum tokens', unit: 'tokens' },
    activeParamsB: { name: 'Active parameters', unit: 'billions' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Payload>(FEED);
    if (data.benchmarkName !== 'RAR-b') throw new Error(`RAR-b suite changed: ${data.benchmarkName}`);

    const parts: Leaderboard['parts'] = {};
    for (const task of data.tasks) {
      parts[`task_${task}`] = { name: task, group: 'Task' };
    }
    board.parts = parts;

    const rows: LeaderboardRow[] = [];
    for (const r of data.rows) {
      if (!r.model?.name || typeof r.meanTask !== 'number' || !Number.isFinite(r.meanTask)) continue;
      const metrics: Record<string, number> = {};
      for (const [task, val] of Object.entries(r.scoresByTask ?? {})) {
        if (typeof val === 'number' && Number.isFinite(val)) {
          metrics[`task_${task}`] = round(val * 100, 2);
        }
      }
      const zeroShot = r.zeroShotPct ?? r.model.zeroShotPct;
      const embDim = r.embeddingDim ?? r.model.embeddingDim;
      const maxTok = r.maxTokens ?? r.model.maxTokens;
      const actParams = r.activeParamsB ?? r.model.activeParamsB;
      const totParams = r.totalParamsB ?? r.model.totalParamsB;
      if (typeof zeroShot === 'number' && Number.isFinite(zeroShot)) metrics.zeroShotPct = round(zeroShot, 2);
      if (typeof embDim === 'number' && Number.isFinite(embDim)) metrics.embeddingDim = embDim;
      if (typeof maxTok === 'number' && Number.isFinite(maxTok)) metrics.maxTokens = maxTok;
      if (typeof actParams === 'number' && Number.isFinite(actParams)) metrics.activeParamsB = round(actParams, 3);

      rows.push({
        model: r.model.name,
        score: round(r.meanTask * 100, 2),
        open: typeof r.model.openWeights === 'boolean' ? r.model.openWeights : undefined,
        license: r.model.license ?? undefined,
        params: typeof totParams === 'number' && totParams > 0 ? round(totParams, 3) : undefined,
        link: r.model.url?.trim() || undefined,
        metrics,
      });
    }
    if (rows.length < 50) throw new Error(`RAR-b row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
