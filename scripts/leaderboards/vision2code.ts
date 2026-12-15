import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, isRefRow, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.11307';

function mapModel(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  const hasR = /\+R$/i.test(s);
  let base = s.replace(/\+R$/i, '').trim();
  if (/^Gemini-3\.1-Flash-Lite/i.test(base)) base = 'Gemini 3.1 Flash-Lite';
  else if (/^GPT-5\.4\s+Mini$/i.test(base)) base = 'GPT-5.4-mini';
  return {
    model: base,
    ...(hasR ? { setting: 'reasoning' } : {}),
  };
}

const PART_KEYS = [
  'chart', 'dvqa', 'figqa', 'mpl', 'geop', 'geoqa', 'geom3k',
  'galg', 'gvqa', 'chem', 'eee', 'phys', 'olymp', 'doc', 'spat',
] as const;

const board: Leaderboard = {
  benchmark: 'vision2code',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 2 primary VLM judge (Qwen3.5-122B) macro-average visual reconstruction score across 15 datasets (scaled from 0-5 to 0-100%), paired with the secondary Kimi-K2.6 judge average and Table 4 render success rate.',
  headline: 'Table 2 primary Qwen3.5-122B VLM judge macro-average score across 15 datasets, scaled from 0-5 to 0-100%.',
  parts: {
    chart: { name: 'ChartQA', unit: '%', better: 'higher' },
    dvqa: { name: 'DVQA', unit: '%', better: 'higher' },
    figqa: { name: 'FigureQA', unit: '%', better: 'higher' },
    mpl: { name: 'Matplotlib', unit: '%', better: 'higher' },
    geop: { name: 'GeoP', unit: '%', better: 'higher' },
    geoqa: { name: 'GeoQA', unit: '%', better: 'higher' },
    geom3k: { name: 'Geometry3K', unit: '%', better: 'higher' },
    galg: { name: 'GeoAlg', unit: '%', better: 'higher' },
    gvqa: { name: 'GraphVQA', unit: '%', better: 'higher' },
    chem: { name: 'Chemistry', unit: '%', better: 'higher' },
    eee: { name: 'EEE', unit: '%', better: 'higher' },
    phys: { name: 'Physics', unit: '%', better: 'higher' },
    olymp: { name: 'Olympiad', unit: '%', better: 'higher' },
    doc: { name: 'Document', unit: '%', better: 'higher' },
    spat: { name: 'Spatial/3D', unit: '%', better: 'higher' },
  },
  stats: {
    kimiJudgeAvg: { name: 'Kimi-K2.6 Judge Avg', unit: '%', better: 'higher' },
    renderSuccess: { name: 'Render Success Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2s = tables.filter((t) => /^Table\s*2\b/i.test(t.caption.trim()) && t.rows.length >= 10);
    if (t2s.length < 1) throw new Error('vision2code: Table 2 not found');
    const t4 = tables.find((t) => /^Table\s*4\b/i.test(t.caption.trim()));

    const kimiByRaw = new Map<string, number>();
    if (t2s[1]) {
      for (const r of t2s[1].rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        const avg = firstNum(r[16]);
        if (raw && avg !== undefined) kimiByRaw.set(raw.toLowerCase(), round(avg * 20, 2));
      }
    }

    const renderByRaw = new Map<string, number>();
    if (t4) {
      for (const r of t4.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        const rs = firstNum(r[1]);
        if (raw && rs !== undefined) renderByRaw.set(raw.toLowerCase(), rs);
      }
    }

    const out: LeaderboardRow[] = [];
    for (const r of t2s[0].rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const avg = firstNum(r[16]);
      if (avg === undefined) continue;

      const { model, setting } = mapModel(raw);
      const metrics: Record<string, number> = {};
      PART_KEYS.forEach((pk, i) => {
        const v = firstNum(r[1 + i]);
        if (v !== undefined) metrics[pk] = round(v * 20, 2);
      });
      const kj = kimiByRaw.get(raw.toLowerCase());
      const rs = renderByRaw.get(raw.toLowerCase());
      if (kj !== undefined) metrics.kimiJudgeAvg = kj;
      if (rs !== undefined) metrics.renderSuccess = rs;

      out.push({
        model,
        ...(setting ? { setting } : {}),
        score: round(avg * 20, 2),
        metrics,
      });
    }
    return out;
  },
};

export default board;
