// LingLanMedBench (TCMAI-BJTU): Traditional Chinese Medicine benchmark across 25,620 Full and 5,200 Hard items.
// Reads the live paginated JSON API at linglan.top/api/leaderboard, taking overall_avg_full (%) as the headline
// and preserving overall_avg_hard plus the seven domain category Full scores in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://linglan.top/';
const FEED = 'https://linglan.top/api/leaderboard?version=v1.0&set=both&page=1&page_size=100';

interface LingLanItem {
  submission?: {
    created_at?: string;
    run_config?: { deep_thinking?: boolean; max_tokens?: number; temperature?: number; top_p?: number } | null;
  };
  overall_avg?: number;
  overall_avg_full?: number;
  overall_avg_hard?: number;
  category_scores?: Record<string, { full?: number; hard?: number }>;
  model?: {
    name?: string;
    open_source?: string | boolean;
    params_bil?: string | number | null;
    moe_active_bil?: string | number | null;
    license?: string | null;
    repo_url?: string | null;
  };
}

interface LingLanResp {
  data?: {
    items?: LingLanItem[];
    pagination?: { page?: number; pages?: number; total?: number };
  };
}

const CATS: [string, string][] = [
  ['TLE', 'tle'],
  ['FTK', 'ftk'],
  ['CPMK', 'cpmk'],
  ['NER', 'ner'],
  ['DR', 'dr'],
  ['DTR', 'dtr'],
  ['DTR-F1', 'dtrF1'],
];

const board: Leaderboard = {
  benchmark: 'linglanmedbench',
  url: PAGE,
  feed: FEED,
  terms: 'Public leaderboard API hosted by TCMAI-BJTU under CC BY 4.0. Robots.txt returns the SPA shell with no crawl restrictions.',
  stats: {
    activeParamsB: { name: 'Active parameters', unit: 'billions', note: 'The active parameters of a mixture-of-experts model.' },
  },
  parts: {
    hard: { name: 'Hard Split Overall', group: 'Split', unit: '%', better: 'higher' },
    tle: { name: 'Licensing Exam (TLE)', group: 'Category', unit: '%', better: 'higher' },
    ftk: { name: 'Fundamental TCM Knowledge (FTK)', group: 'Category', unit: '%', better: 'higher' },
    cpmk: { name: 'Chinese Patent Medicine (CPMK)', group: 'Category', unit: '%', better: 'higher' },
    ner: { name: 'Information Extraction (NER)', group: 'Category', unit: '%', better: 'higher' },
    dr: { name: 'Decision Recognition (DR)', group: 'Category', unit: '%', better: 'higher' },
    dtr: { name: 'Clinical Generation Exact (DTR)', group: 'Category', unit: '%', better: 'higher' },
    dtrF1: { name: 'Clinical Generation Soft F1 (DTR-F1)', group: 'Category', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const items: LingLanItem[] = [];
    for (let page = 1; page <= 10; page++) {
      const url = `https://linglan.top/api/leaderboard?version=v1.0&set=both&page=${page}&page_size=100`;
      const resp = await fetchJson<LingLanResp>(url);
      const batch = resp.data?.items ?? [];
      items.push(...batch);
      const { pages = 1, total, page: current } = resp.data?.pagination ?? {};
      if (pages > 10 || (current != null && current !== page) || (!batch.length && page < pages)) {
        throw new Error('Incomplete LingLanMedBench pagination');
      }
      if (page >= pages) {
        if (typeof total === 'number' && total !== items.length) throw new Error('Incomplete LingLanMedBench rows');
        break;
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const it of items) {
      const m = it.model;
      const name = m?.name?.trim();
      const score = typeof it.overall_avg_full === 'number' ? it.overall_avg_full : it.overall_avg;
      if (!name || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      if (typeof it.overall_avg_hard === 'number' && Number.isFinite(it.overall_avg_hard)) metrics.hard = it.overall_avg_hard;
      for (const [srcKey, dstKey] of CATS) {
        const v = it.category_scores?.[srcKey]?.full;
        if (typeof v === 'number' && Number.isFinite(v)) metrics[dstKey] = v;
      }
      const openStr = String(m?.open_source ?? '').toLowerCase();
      const open = openStr === 'true' ? true : openStr === 'false' ? false : undefined;
      const pNum = m?.params_bil != null ? Number(m.params_bil) : NaN;
      const params = Number.isFinite(pNum) && pNum > 0 ? pNum : undefined;
      const active = Number(m?.moe_active_bil);
      if (Number.isFinite(active) && active > 0 && (params === undefined || active <= params)) metrics.activeParamsB = active;
      // Keep the submission day as published. The API also gives the model creation and later edit dates.
      const created = it.submission?.created_at;
      const day = typeof created === 'string' ? created.match(/^(\d{4}-\d{2}-\d{2})(?:T|$)/)?.[1] : undefined;
      const date = day && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().startsWith(day) ? day : undefined;
      const config = it.submission?.run_config;
      const settings: string[] = [];
      if (typeof config?.deep_thinking === 'boolean') settings.push(config.deep_thinking ? 'deep thinking' : 'deep thinking off');
      for (const key of ['max_tokens', 'temperature', 'top_p'] as const) {
        const value = config?.[key];
        if (typeof value === 'number' && Number.isFinite(value)) settings.push(key + '=' + value);
      }
      const license = m?.license?.trim() || undefined;
      const link = m?.repo_url && /^https?:\/\//.test(m.repo_url.trim()) ? m.repo_url.trim() : undefined;
      rows.push({
        model: guardSnapshot(name),
        score,
        date,
        setting: settings.join(', ') || undefined,
        open,
        params,
        license,
        link,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`LingLanMedBench expected >= 10 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
