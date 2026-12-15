import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.30038';

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (s === 'Gemini-2.5-Pro') return 'Gemini 2.5 Pro (snapshot unspecified)';
  if (s === 'Kimi-K2-Instruct') return 'Kimi K2 Instruct (snapshot unspecified)';
  if (s === 'DeepSeek-R1') return 'DeepSeek-R1 (snapshot unspecified)';
  if (s === 'Qwen3-Coder-480B') return 'Qwen3-Coder-480B-A35B-Instruct';
  if (s === 'Llama-3.1-405B-Instruct') return 'Llama 3.1 405B';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'geocodebench-3d-vision',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Main LLM evaluation results across 100 3D geometric vision coding problems (Table 2) in GeoCodeBench (arXiv:2603.30038, CC BY 4.0).',
  headline: 'Overall unit-test pass rate (%) across 100 3D geometric computer vision implementation problems spanning general 3D capability and research capability.',
  parts: {
    general: { name: 'General 3D', unit: '%', better: 'higher', note: 'Pass rate (%) on General 3D Capability problems (Table 2).' },
    research: { name: 'Research', unit: '%', better: 'higher', note: 'Pass rate (%) on Research Capability problems (Table 2).' },
    geoTrans: { name: 'Geometric Transformations', unit: '%', better: 'higher', note: 'Pass rate (%) on Geometric Transformations (Table 2).' },
    mechOpt: { name: 'Mechanics & Optics', unit: '%', better: 'higher', note: 'Pass rate (%) on Mechanics/Optics Formulation (Table 2).' },
    algorithm: { name: 'Novel Algorithm', unit: '%', better: 'higher', note: 'Pass rate (%) on Novel Algorithm Implementation (Table 2).' },
    routing: { name: 'Geometric Logic Routing', unit: '%', better: 'higher', note: 'Pass rate (%) on Geometric Logic Routing (Table 2).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t2 = findTable(html, /Table\s+2\s*:.*Performance of Representative LLMs on GeoCodeBench/i);
    const entries: LeaderboardRow[] = [];
    for (const r of t2.rows) {
      if (r.length < 9) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^Model$/i.test(raw)) continue;
      const overall = num(r[2]);
      if (overall == null) continue;
      const metrics: Record<string, number> = {};
      const gen = num(r[3]); if (gen != null) metrics.general = gen;
      const res = num(r[4]); if (res != null) metrics.research = res;
      const gt = num(r[5]); if (gt != null) metrics.geoTrans = gt;
      const mo = num(r[6]); if (mo != null) metrics.mechOpt = mo;
      const alg = num(r[7]); if (alg != null) metrics.algorithm = alg;
      const rt = num(r[8]); if (rt != null) metrics.routing = rt;
      entries.push({ model: normModel(raw), score: overall, metrics });
    }
    return entries;
  },
};

export default board;
