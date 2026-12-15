import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.31251';

// Section 5.1 specifies Qwen2.5-VL-7B and Qwen3-VL-8B (Table 2 abbreviates them as Qwen2.5-7B and Qwen3-8B).
// GPT-4o, Gemini-2.0 Flash, Gemini-2.5 Pro, Qwen-VL Max, and Qwen3-VL-8B (variant unspecified) stay guarded.
function canonicalModel(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').replace(/\s*-\s*/g, '-').trim();
  if (/^Qwen2\.5(?:-VL)?-7B$/i.test(s)) return 'Qwen2.5-VL-7B';
  if (/^Qwen3(?:-VL)?-8B$/i.test(s)) return 'Qwen3-VL-8B';
  if (/^InternVL\s*2\.5-8B$/i.test(s)) return 'InternVL2.5-8B';
  if (/^InternVL\s*3-8B$/i.test(s)) return 'InternVL3-8B';
  if (/^Gemini-?2\.0\s*Flash$/i.test(s)) return 'Gemini 2.0 Flash';
  if (/^Gemini-?2\.5\s*Pro$/i.test(s)) return 'Gemini 2.5 Pro';
  if (/^Gemini-?3\s*Flash$/i.test(s)) return 'Gemini 3 Flash';
  if (/^Qwen-?VL\s*Max$/i.test(s)) return 'Qwen-VL-Max';
  return s;
}

export default {
  benchmark: 'ergeobench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ERGeoBench (arXiv:${ARXIV}) HTML Tables 2, 3, 11, and 12, licensed under CC BY 4.0.`,
  headline:
    'Embodied-view Geo-localization Score (GLS, 0 to 100%, higher is better) from Tables 2 and 11, with Single-view and Panorama-view GLS plus Foundational Perception, Spatial Awareness, and Common Sense averages from Tables 3 and 12 in parts.',
  parts: {
    singleGls: { name: 'Single-View GLS', group: 'Setting' },
    panoramaGls: { name: 'Panorama-View GLS', group: 'Setting' },
    foundationalPerception: { name: 'Foundational Perception', group: 'Capability' },
    spatialAwareness: { name: 'Spatial Awareness', group: 'Capability' },
    commonSense: { name: 'Common Sense', group: 'Capability' },
  },
  stats: {
    embodiedStreet: { name: 'Embodied Street Accuracy', unit: '%', better: 'higher' },
    embodiedCity: { name: 'Embodied City Accuracy', unit: '%', better: 'higher' },
    embodiedCountry: { name: 'Embodied Country Accuracy', unit: '%', better: 'higher' },
    embodiedAcc1km: { name: 'Embodied Acc@1km', unit: '%', better: 'higher' },
    embodiedAcc25km: { name: 'Embodied Acc@25km', unit: '%', better: 'higher' },
    embodiedAcc200km: { name: 'Embodied Acc@200km', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /Performance comparison of proprietary and open-source/i.test(x.caption),
    );
    if (!t2) throw new Error('ergeobench: Table 2 not found');
    const t3 = tables.find(
      (x) => /Table 3\b/i.test(x.caption) && /Fine-grained capability assessment/i.test(x.caption),
    );
    const t11 = tables.find(
      (x) => /Table 11\b/i.test(x.caption) && /GPT-4o, GPT-5, and o1/i.test(x.caption),
    );
    const t12 = tables.find(
      (x) => /Table 12\b/i.test(x.caption) && /Capability-level comparison/i.test(x.caption),
    );

    const byModel = new Map<string, { score?: number; metrics: Record<string, number> }>();
    const ensure = (canon: string) => {
      let rec = byModel.get(canon);
      if (!rec) {
        rec = { metrics: {} };
        byModel.set(canon, rec);
      }
      return rec;
    };

    // Table 2: columns 2..10 are models; three vertical blocks (Single Geo, Panorama, Embodied).
    const t2Models = (t2.rows[1] ?? []).slice(2).map(canonicalModel);
    let block: 'single' | 'panorama' | 'embodied' = 'single';
    for (const r of t2.rows.slice(2)) {
      const grp = (r[0] ?? '').trim();
      const metric = (r[1] ?? '').trim();
      if (/^Single/i.test(grp)) block = 'single';
      else if (/^Panorama/i.test(grp)) block = 'panorama';
      else if (/^Embodied/i.test(grp)) block = 'embodied';

      for (let i = 0; i < t2Models.length; i++) {
        const canon = t2Models[i];
        if (!canon) continue;
        const v = firstNum(r[i + 2]);
        if (v === undefined) continue;
        const rec = ensure(canon);

        if (/^GLS\b/i.test(metric)) {
          if (block === 'single') rec.metrics.singleGls = round(v, 2);
          else if (block === 'panorama') rec.metrics.panoramaGls = round(v, 2);
          else if (block === 'embodied') rec.score = round(v, 2);
        } else if (block === 'embodied') {
          if (/^Street\b/i.test(metric)) rec.metrics.embodiedStreet = round(v, 2);
          else if (/^City\b/i.test(metric)) rec.metrics.embodiedCity = round(v, 2);
          else if (/^Country\b/i.test(metric)) rec.metrics.embodiedCountry = round(v, 2);
          else if (/^Acc\.@1km\b/i.test(metric)) rec.metrics.embodiedAcc1km = round(v, 2);
          else if (/^Acc\.@25km\b/i.test(metric)) rec.metrics.embodiedAcc25km = round(v, 2);
          else if (/^Acc\.@200km\b/i.test(metric)) rec.metrics.embodiedAcc200km = round(v, 2);
        }
      }
    }

    // Table 3: capability Avg. rows across models (different column order than Table 2).
    if (t3) {
      const t3Models = (t3.rows[1] ?? []).slice(2).map(canonicalModel);
      for (const r of t3.rows.slice(2)) {
        const dim = (r[0] ?? '').trim();
        const sub = (r[1] ?? '').trim();
        if (!/^Avg\.?$/i.test(sub)) continue;
        let key: string | undefined;
        if (/^Foundational Perception/i.test(dim)) key = 'foundationalPerception';
        else if (/^Spatial Awareness/i.test(dim)) key = 'spatialAwareness';
        else if (/^Common Sense/i.test(dim)) key = 'commonSense';
        if (!key) continue;
        for (let i = 0; i < t3Models.length; i++) {
          const canon = t3Models[i];
          const v = firstNum(r[i + 2]);
          if (canon && v !== undefined) ensure(canon).metrics[key] = round(v, 2);
        }
      }
    }

    // Table 11: supplementary GLS for GPT-5 and o1 (skip GPT-4o already parsed from Table 2).
    if (t11) {
      for (const r of t11.rows.slice(1)) {
        const canon = canonicalModel(r[0] ?? '');
        if (!canon || canon === 'GPT-4o') continue;
        const setting = (r[1] ?? '').trim();
        const v = firstNum(r[2]);
        if (v === undefined) continue;
        const rec = ensure(canon);
        if (/^Single/i.test(setting)) rec.metrics.singleGls = round(v, 2);
        else if (/^Panorama/i.test(setting)) rec.metrics.panoramaGls = round(v, 2);
        else if (/^Embodied/i.test(setting)) rec.score = round(v, 2);
      }
    }

    // Table 12: supplementary capability scores for GPT-5 and o1.
    if (t12) {
      const t12Models = (t12.rows[0] ?? []).slice(1).map(canonicalModel);
      for (const r of t12.rows.slice(1)) {
        const dim = (r[0] ?? '').trim();
        let key: string | undefined;
        if (/^Foundational Perception/i.test(dim)) key = 'foundationalPerception';
        else if (/^Spatial Awareness/i.test(dim)) key = 'spatialAwareness';
        else if (/^Common Sense/i.test(dim)) key = 'commonSense';
        if (!key) continue;
        for (let i = 0; i < t12Models.length; i++) {
          const canon = t12Models[i];
          if (!canon || canon === 'GPT-4o') continue;
          const v = firstNum(r[i + 1]);
          if (v !== undefined) ensure(canon).metrics[key] = round(v, 2);
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [canon, rec] of byModel) {
      if (rec.score === undefined) continue;
      rows.push({
        model: guardSnapshot(canon),
        score: rec.score,
        metrics: rec.metrics,
      });
    }

    if (rows.length < 11) throw new Error(`ergeobench: expected >=11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
