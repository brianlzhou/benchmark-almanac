// ViDoRe v2 evaluates multimodal document retrieval across economics, biomedical, and ESG document collections.
// Reads live MTEB backend scores for ViDoRe(v2) (mean nDCG@5 on 0 to 1 score scale), matching vidore-v3.ts conventions.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const FEED = 'https://mteb-leaderboard-backend.hf.space/v1/benchmarks/ViDoRe%28v2%29/scores';

interface MtebRow {
  model: {
    name: string;
    modelType?: string;
    openWeights?: boolean;
    license?: string;
    opennessScore?: number;
    memoryUsageMb?: number;
  };
  totalParamsB?: number;
  activeParamsB?: number;
  maxTokens?: number;
  meanTask: number;
  scoresByTask?: Record<string, number>;
  embeddingDim?: number;
}

const board: Leaderboard = {
  benchmark: 'vidore-v2',
  url: 'https://huggingface.co/spaces/vidore/vidore-leaderboard',
  feed: FEED,
  terms: 'Public MTEB leaderboard backend API serving ViDoRe(v2) results under open attribution.',
  parts: {
    Vidore2EconomicsReportsRetrieval: { name: 'Economics reports', unit: 'score', better: 'higher' },
    Vidore2BioMedicalLecturesRetrieval: { name: 'Biomedical lectures', unit: 'score', better: 'higher' },
    Vidore2ESGReportsHLRetrieval: { name: 'ESG reports (human-labeled)', unit: 'score', better: 'higher' },
    Vidore2ESGReportsRetrieval: { name: 'ESG reports', unit: 'score', better: 'higher' },
  },
  stats: {
    activeParamsB: { name: 'Active parameters', unit: 'billions' },
    maxTokens: { name: 'Maximum tokens', unit: 'tokens' },
    embeddingDim: { name: 'Embedding dimensions', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ rows: MtebRow[] }>(FEED);
    const rows: LeaderboardRow[] = [];
    for (const r of data.rows ?? []) {
      if (!r.model?.name || !Number.isFinite(r.meanTask)) continue;
      const metrics: Record<string, number> = {};
      for (const [k, v] of Object.entries(r.scoresByTask ?? {})) {
        if (typeof v === 'number' && Number.isFinite(v)) metrics[k] = v;
      }
      if (typeof r.activeParamsB === 'number' && Number.isFinite(r.activeParamsB) && r.activeParamsB >= 0) metrics.activeParamsB = r.activeParamsB;
      if (typeof r.maxTokens === 'number' && Number.isFinite(r.maxTokens) && r.maxTokens >= 0) metrics.maxTokens = r.maxTokens;
      if (typeof r.embeddingDim === 'number' && Number.isFinite(r.embeddingDim) && r.embeddingDim >= 0) metrics.embeddingDim = r.embeddingDim;
      rows.push({
        model: r.model.name,
        ...(typeof r.totalParamsB === 'number' && r.totalParamsB > 0 ? { params: r.totalParamsB } : {}),
        ...(typeof r.model.openWeights === 'boolean' ? { open: r.model.openWeights } : {}),
        ...(r.model.license ? { license: r.model.license } : {}),
        score: r.meanTask,
        ...(r.model.modelType ? { setting: r.model.modelType } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 20) throw new Error('ViDoRe v2 MTEB feed returned too few rows');
    return rows;
  },
};

export default board;
