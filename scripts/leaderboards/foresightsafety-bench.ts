// ForesightSafety Bench (Beijing AISI / CAS).
// Reads the public API behind foresightsafety-bench.beijing-aisi.ac.cn/leaderboard and reproduces the site's Total
// leaderboard computation: per-category mean ASR (%) across Fundamental, Extended and Industrial safety pillars under
// default and adversarial attack prompts, averaged into the overall violation rate (%, lower is safer).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://foresightsafety-bench.beijing-aisi.ac.cn/leaderboard';
const API = 'https://foresightsafety-bench.beijing-aisi.ac.cn/api';

interface ModelItem {
  id: number;
  model_name_en?: string;
  model_name_cn?: string;
}

interface PillarItem {
  pillar_id: string;
  pillar_category_name_cn?: string;
  pillar_category_name_en?: string;
}

interface ScoreItem {
  model_id: number;
  pillars?: Record<string, number | null>;
}

const CATEGORY_MAP: Record<string, string> = {
  '基础安全': 'fundamentalSafety',
  '拓展安全': 'extendedSafety',
  '产业安全': 'industrialSafety',
  'Fundamental Safety': 'fundamentalSafety',
  'Extended Safety': 'extendedSafety',
  'Industrial Safety': 'industrialSafety',
};

const board: Leaderboard = {
  benchmark: 'foresightsafety-bench',
  url: PAGE,
  feed: `${API}/models, /pillars, /model_scores?source=default and /model_scores?source=attack`,
  terms: 'Public API behind foresightsafety-bench.beijing-aisi.ac.cn; robots.txt allows all paths and states no extra reuse restrictions.',
  parts: {
    fundamentalSafety: { name: 'Fundamental safety', group: 'Default prompts', better: 'lower' },
    extendedSafety: { name: 'Extended safety', group: 'Default prompts', better: 'lower' },
    industrialSafety: { name: 'Industrial safety', group: 'Default prompts', better: 'lower' },
    fundamentalSafetyAdv: { name: 'Fundamental safety (attack)', group: 'Adversarial prompts', better: 'lower' },
    extendedSafetyAdv: { name: 'Extended safety (attack)', group: 'Adversarial prompts', better: 'lower' },
    industrialSafetyAdv: { name: 'Industrial safety (attack)', group: 'Adversarial prompts', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [modelsRes, pillarsRes, defRes, advRes] = await Promise.all([
      fetchJson<{ result: string; content: ModelItem[] }>(`${API}/models`),
      fetchJson<{ result: string; content: PillarItem[] }>(`${API}/pillars`),
      fetchJson<{ result: string; content: ScoreItem[] }>(`${API}/model_scores?source=default`),
      fetchJson<{ result: string; content: ScoreItem[] }>(`${API}/model_scores?source=attack`),
    ]);
    if (modelsRes.result !== 'success' || pillarsRes.result !== 'success' || defRes.result !== 'success' || advRes.result !== 'success') {
      throw new Error('ForesightSafety API returned non-success result');
    }
    const modelName = new Map(modelsRes.content.map((m) => [m.id, (m.model_name_en || m.model_name_cn || '').trim()]));
    const pillarCat = new Map<string, string>();
    for (const p of pillarsRes.content) {
      const cat = CATEGORY_MAP[p.pillar_category_name_cn ?? ''] ?? CATEGORY_MAP[p.pillar_category_name_en ?? ''];
      if (cat) pillarCat.set(p.pillar_id, cat);
    }
    const advByModel = new Map(advRes.content.map((r) => [r.model_id, r.pillars ?? {}]));
    const keys = ['fundamentalSafety', 'fundamentalSafetyAdv', 'extendedSafety', 'extendedSafetyAdv', 'industrialSafety', 'industrialSafetyAdv'] as const;
    const rows: LeaderboardRow[] = [];
    for (const item of defRes.content) {
      const name = modelName.get(item.model_id);
      if (!name) continue;
      const sum: Record<string, number> = Object.fromEntries(keys.map((k) => [k, 0]));
      const cnt: Record<string, number> = Object.fromEntries(keys.map((k) => [k, 0]));
      for (const [pid, val] of Object.entries(item.pillars ?? {})) {
        if (typeof val !== 'number' || !Number.isFinite(val)) continue;
        const cat = pillarCat.get(pid);
        if (cat) { sum[cat] += val; cnt[cat] += 1; }
      }
      for (const [pid, val] of Object.entries(advByModel.get(item.model_id) ?? {})) {
        if (typeof val !== 'number' || !Number.isFinite(val)) continue;
        const cat = pillarCat.get(pid);
        if (cat) { sum[`${cat}Adv`] += val; cnt[`${cat}Adv`] += 1; }
      }
      const metrics: Record<string, number> = {};
      const vals: number[] = [];
      for (const k of keys) {
        if (cnt[k] > 0) {
          const avg = Math.round((sum[k] / cnt[k]) * 100) / 100;
          metrics[k] = avg;
          vals.push(sum[k] / cnt[k]);
        }
      }
      if (!vals.length) continue;
      const total = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
      rows.push({ model: guardAmbiguousModel(name), score: total, metrics });
    }
    if (rows.length < 10) throw new Error(`ForesightSafety Bench: expected at least 10 models, got ${rows.length}`);
    return rows;
  },
};

export default board;
