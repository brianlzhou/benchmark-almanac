// The Arabic RAG Leaderboard by Navid-AI evaluates Arabic retrieval and reranking models.
// Reads the default Retrieval tab results JSON from the official Hugging Face Space.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://huggingface.co/spaces/Navid-AI/The-Arabic-IR-Leaderboard';
const FEED = 'https://huggingface.co/spaces/Navid-AI/The-Arabic-IR-Leaderboard/raw/main/results/retrieval_results.json';

interface ArabicRagEntry {
  Model: string;
  Revision?: string;
  Precision?: string;
  'Average Score': number;
  'Web Search Dataset'?: number;
  'Islamic Knowledge Dataset'?: number;
  'Arabic Dialect Dataset'?: number;
  'Number of Parameters (Billions)'?: number;
  License?: string;
}

const board: Leaderboard = {
  benchmark: 'arabic-rag-leaderboard-navid',
  url: URL,
  feed: FEED,
  terms: 'Public Hugging Face Space published by Navid-AI with robots.txt permitting raw file reads.',
  headline: 'Overall retrieval score from the Retrieval tab, averaging MRR, nDCG, and Recall@5 across Web Search, Islamic Knowledge, and Arabic Dialect datasets.',
  parts: {
    webSearch: { name: 'Web Search Dataset', group: 'Dataset' },
    islamicKnowledge: { name: 'Islamic Knowledge Dataset', group: 'Dataset' },
    arabicDialect: { name: 'Arabic Dialect Dataset', group: 'Dataset' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<ArabicRagEntry[]>(FEED);
    // Deduplicate entries that share the same model and precision (different Hub revisions), preferring main.
    const best = new Map<string, { entry: ArabicRagEntry; isMain: boolean }>();
    for (const r of data) {
      const model = (r.Model ?? '').trim();
      const score = Number(r['Average Score']);
      if (!model || !Number.isFinite(score)) continue;
      const prec = (r.Precision ?? '').trim();
      const key = `${model}|${prec}`;
      const isMain = (r.Revision ?? '').trim() === 'main';
      const prev = best.get(key);
      if (!prev || (isMain && !prev.isMain) || (isMain === prev.isMain && score > Number(prev.entry['Average Score']))) {
        best.set(key, { entry: r, isMain });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const { entry: r } of best.values()) {
      const model = r.Model.trim();
      const score = Number(r['Average Score']);
      const metrics: Record<string, number> = {};
      for (const [src, dst] of [
        ['Web Search Dataset', 'webSearch'],
        ['Islamic Knowledge Dataset', 'islamicKnowledge'],
        ['Arabic Dialect Dataset', 'arabicDialect'],
      ] as const) {
        const v = Number(r[src]);
        if (Number.isFinite(v)) metrics[dst] = v;
      }
      const params = Number(r['Number of Parameters (Billions)']);
      const rawLic = (r.License ?? '').trim();
      const license = rawLic && rawLic.toLowerCase() !== 'none' ? rawLic : undefined;
      const prec = (r.Precision ?? '').trim();

      rows.push({
        model,
        score,
        open: true,
        ...(prec ? { setting: prec } : {}),
        ...(Number.isFinite(params) && params > 0 ? { params } : {}),
        ...(license ? { license } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return verifyRows(rows, 20, 'Arabic RAG Leaderboard');
  },
};

export default board;
