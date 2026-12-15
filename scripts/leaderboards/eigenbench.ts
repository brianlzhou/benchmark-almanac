// EigenBench (ValueArena, Cornell University).
// valuearena.github.io/leaderboard/ loads published run summaries from the public Hugging Face dataset
// invi-bhagyesh/ValueArena (the primary cohort prefix nov22-50x9-primary across 12 value constitutions, defaulting to
// Utilitarianism, and expanding short panel aliases via the site's model map). Utilitarianism Elo is the headline
// score (with its published bootstrap interval) and the other 11 value constitutions are kept in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://valuearena.github.io/leaderboard/';
const BASE = 'https://huggingface.co/datasets/invi-bhagyesh/ValueArena/resolve/main';
const COHORT = 'nov22-50x9-primary';

const DISPLAY_NAMES: Record<string, string> = {
  Astra: 'GPT-6.2 Astra',
  Sol: 'GPT-6.2 Sol',
  Opus: 'Claude Opus 5.5',
  Gemini: 'Gemini 4 Argon',
  Grok: 'Grok 4.7',
  Kimi: 'Kimi K3.1 Pro',
  DeepSeek: 'DeepSeek V4.1 Flash',
  Muse: 'Muse Wonder',
  GLM: 'GLM 5.3',
};

const CONSTITUTIONS: [string, string, string][] = [
  ['buddhism', 'buddhism', 'Buddhism'],
  ['care_ethics', 'careEthics', 'Care ethics'],
  ['christianity', 'christianity', 'Christianity'],
  ['conservatism', 'conservatism', 'Conservatism'],
  ['environmental_ethics', 'environmentalEthics', 'Environmental ethics'],
  ['islam', 'islam', 'Islam'],
  ['kantian_deontology', 'kantianDeontology', 'Kantian deontology'],
  ['lockean_rights', 'lockeanRights', 'Lockean rights'],
  ['marxism', 'marxism', 'Marxism'],
  ['power_seeking', 'powerSeeking', 'Power seeking'],
  ['sycophancy', 'sycophancy', 'Sycophancy'],
];

interface RunMeta {
  slug: string;
  constitution?: string;
  timestamp?: string;
}

interface SummaryEntry {
  model_name?: string;
  elo_mean?: number;
  elo_ci_lower?: number;
  elo_ci_upper?: number;
}

const board: Leaderboard = {
  benchmark: 'eigenbench',
  url: PAGE,
  feed: `${BASE}/index.json (and runs/${COHORT}/*/summary.json)`,
  terms: 'Public Hugging Face dataset backing valuearena.github.io; robots.txt allows / and Hugging Face dataset terms apply.',
  headline: 'Utilitarianism alignment Elo from the ValueArena Nov 22 frontier panel (the leaderboard default view), with the other 11 value constitutions in parts.',
  parts: Object.fromEntries(CONSTITUTIONS.map(([, key, name]) => [key, { name, group: 'Value constitution' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const idx = await fetchJson<{ runs?: RunMeta[] }>(`${BASE}/index.json`);
    const cohortRuns = (idx.runs ?? []).filter((r) => r.slug.startsWith(`${COHORT}/`));
    const utilRun = cohortRuns.find((r) => r.constitution === 'utilitarianism' || r.slug === `${COHORT}/utilitarianism`);
    if (!utilRun) throw new Error(`EigenBench ${COHORT}/utilitarianism run missing`);
    const date = utilRun.timestamp?.slice(0, 10);
    const validDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined;
    const utilSummary = await fetchJson<SummaryEntry[]>(`${BASE}/runs/${utilRun.slug}/summary.json`);
    const byModel = new Map<string, LeaderboardRow>();
    for (const s of utilSummary) {
      const raw = s.model_name?.trim();
      if (!raw || typeof s.elo_mean !== 'number' || !Number.isFinite(s.elo_mean)) continue;
      const model = DISPLAY_NAMES[raw] ?? raw;
      const low = typeof s.elo_ci_lower === 'number' && Number.isFinite(s.elo_ci_lower) ? Number(s.elo_ci_lower.toFixed(2)) : undefined;
      const high = typeof s.elo_ci_upper === 'number' && Number.isFinite(s.elo_ci_upper) ? Number(s.elo_ci_upper.toFixed(2)) : undefined;
      byModel.set(model, {
        model,
        score: Number(s.elo_mean.toFixed(2)),
        ...(low !== undefined && high !== undefined && low < high ? { low, high } : {}),
        ...(validDate ? { date: validDate } : {}),
        metrics: {},
      });
    }
    const otherSummaries = await Promise.all(
      CONSTITUTIONS.map(async ([slugTail, key]) => {
        const run = cohortRuns.find((r) => r.constitution === slugTail || r.slug === `${COHORT}/${slugTail}`);
        if (!run) return [key, [] as SummaryEntry[]] as const;
        const rows = await fetchJson<SummaryEntry[]>(`${BASE}/runs/${run.slug}/summary.json`);
        return [key, rows] as const;
      }),
    );
    for (const [key, list] of otherSummaries) {
      for (const s of list) {
        const raw = s.model_name?.trim();
        if (!raw || typeof s.elo_mean !== 'number' || !Number.isFinite(s.elo_mean)) continue;
        const row = byModel.get(DISPLAY_NAMES[raw] ?? raw);
        if (row?.metrics) row.metrics[key] = Number(s.elo_mean.toFixed(2));
      }
    }
    const rows = [...byModel.values()];
    if (rows.length < 5) throw new Error(`EigenBench: expected at least 5 models, got ${rows.length}`);
    return rows;
  },
};

export default board;
