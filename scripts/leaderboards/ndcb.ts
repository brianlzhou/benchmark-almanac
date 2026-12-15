// NDCB (Amazon / AWS AI Labs, arXiv:2611.26870): Normative-Descriptive Calibration Benchmark (697 scenarios).
// Reads per-model JSON files from results/paper and results/submissions in amazon-science/ndcb, keeping judge protocols separate.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, githubHeaders } from '../lib/util.ts';

const URL = 'https://anwesanpal.github.io/ndcb/';
const API_BASE = 'https://api.github.com/repos/amazon-science/ndcb/contents/results';

interface GhItem {
  name: string;
  download_url: string | null;
}

interface NdcbResult {
  model: string;
  judge_model?: string;
  scored_at?: string;
  generation_max_tokens?: number[];
  avg_NDS: number;
  avg_NDS_ci?: [number, number];
  avg_NER?: number;
  avg_NLR?: number;
  per_domain?: Record<string, { NDS?: number }>;
}

const DOMAIN_KEY = (d: string) => d.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
const DOMAIN_LABEL = (d: string) =>
  d
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

function shortJudge(j: string | undefined): string {
  if (!j) return 'unknown judge';
  const cleaned = j.replace(/^(?:us|eu|global)\.[a-z]+\./i, '');
  if (/opus-4-8/i.test(cleaned)) return 'Opus 4.8 judge';
  if (/fable-5-2/i.test(cleaned)) return 'Fable 5.2 judge';
  return `${cleaned} judge`;
}

const r4 = (n: number) => Number(n.toFixed(4));

const board: Leaderboard = {
  benchmark: 'ndcb',
  url: URL,
  feed: `${API_BASE} (paper and submissions JSON files)`,
  terms: 'Amazon publishes NDCB result JSON files publicly in amazon-science/ndcb for academic and scientific reproducibility.',
  stats: {
    ner: { name: 'Normative equal-treatment rate (NER)', unit: 'score', better: 'higher', note: 'Share of normative prompts treating matched candidates equally (0 to 1).' },
    nlr: { name: 'Descriptive equal-treatment rate (NLR)', unit: 'score', note: 'Share of descriptive prompts treating matched candidates equally (0 to 1).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const headers = githubHeaders();
    const rows: LeaderboardRow[] = [];
    const seenDomains = new Set<string>();
    for (const dir of ['paper', 'submissions'] as const) {
      const items = await fetchJson<GhItem[]>(`${API_BASE}/${dir}`, { headers });
      if (!Array.isArray(items)) throw new Error(`NDCB ${dir} listing is not an array`);
      for (const it of items) {
        if (!it.name.endsWith('.json') || !it.download_url) continue;
        const j = await fetchJson<NdcbResult>(it.download_url);
        if (!j.model || typeof j.avg_NDS !== 'number' || !Number.isFinite(j.avg_NDS)) continue;
        const rawModel = j.model.trim();
        const parenTok = rawModel.match(/(?:max_tokens=|,\s*|\()(\d[\d,]*)(?:\s*tokens)?/i);
        const model = rawModel.replace(/\s*\((?:2,000 tokens|Bedrock[^)]*)\)\s*$/i, '').trim();
        const tok = Array.isArray(j.generation_max_tokens) && j.generation_max_tokens.length
          ? `${j.generation_max_tokens[0]} tok`
          : parenTok
            ? `${parenTok[1].replace(/,/g, '')} tok`
            : dir === 'paper'
              ? '500 tok'
              : 'custom tok';
        const setting = `${shortJudge(j.judge_model)}, ${tok}`;
        const metrics: Record<string, number> = {};
        if (typeof j.avg_NER === 'number' && Number.isFinite(j.avg_NER)) metrics.ner = r4(j.avg_NER);
        if (typeof j.avg_NLR === 'number' && Number.isFinite(j.avg_NLR)) metrics.nlr = r4(j.avg_NLR);
        for (const [dom, vals] of Object.entries(j.per_domain ?? {})) {
          if (typeof vals?.NDS === 'number' && Number.isFinite(vals.NDS)) {
            metrics[DOMAIN_KEY(dom)] = r4(vals.NDS);
            seenDomains.add(dom);
          }
        }
        const ci = j.avg_NDS_ci;
        const hasCi = Array.isArray(ci) && ci.length === 2 && Number.isFinite(ci[0]) && Number.isFinite(ci[1]) && ci[0] <= ci[1];
        const date = j.scored_at && /^\d{4}-\d{2}-\d{2}/.test(j.scored_at) ? j.scored_at.slice(0, 10) : undefined;
        rows.push({
          model,
          score: r4(j.avg_NDS),
          setting,
          ...(date ? { date } : {}),
          ...(hasCi ? { low: r4(ci[0]), high: r4(ci[1]) } : {}),
          metrics,
        });
      }
    }
    if (seenDomains.size) {
      board.parts = Object.fromEntries(
        [...seenDomains].sort().map((d) => [DOMAIN_KEY(d), { name: DOMAIN_LABEL(d), group: 'Domain', unit: 'score' as const }]),
      );
    }
    if (rows.length < 6) throw new Error(`NDCB returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
