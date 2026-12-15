import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseSpanTables, firstNum, guardSnapshot, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.27887';

const MODEL_MAP: Record<string, string> = {
  'ds-v4-flash': 'DeepSeek-V4-Flash',
  'ds-v4-pro': 'DeepSeek-V4-Pro',
  'db-2.0-pro': 'Doubao-Seed-2.0-Pro',
  'db-2.0-lite': 'Doubao-Seed-2.0-Lite',
  'hy3-preview': 'Hunyuan3-Preview',
};

const board: Leaderboard = {
  benchmark: 'portbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 2 Compounding-Error Portfolio Score (CEPS, scaled to 0-100%) across Conservative, Balanced, and Aggressive risk profiles, paired with Table 1 correlation QA mean and Balanced-profile financial metrics.',
  headline: 'Unweighted mean of Table 2 Conservative, Balanced, and Aggressive CEPS scores (scaled to percentages).',
  parts: {
    conservative: { name: 'Conservative CEPS', unit: '%', better: 'higher' },
    balanced: { name: 'Balanced CEPS', unit: '%', better: 'higher' },
    aggressive: { name: 'Aggressive CEPS', unit: '%', better: 'higher' },
  },
  stats: {
    qaMean: { name: 'Correlation QA Mean', unit: '%', better: 'higher' },
    balancedSharpe: { name: 'Balanced Sharpe', unit: 'score', better: 'higher' },
    balancedReturn: { name: 'Balanced Return', unit: '%', better: 'higher' },
    balancedMaxDd: { name: 'Balanced Max Drawdown', unit: '%', better: 'higher' },
    balancedVol: { name: 'Balanced Volatility', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const spans = parseSpanTables(html);
    const t2 = spans.find((t) => /^Table\s*2\b/i.test(t.caption.trim()) && t.rows.length >= 30);
    if (!t2) throw new Error('portbench: Table 2 not found');
    const t1 = spans.find((t) => /^Table\s*1\b/i.test(t.caption.trim()));

    const qaByModel = new Map<string, number>();
    if (t1) {
      for (const r of t1.rows.slice(1)) {
        const key = (r[0] ?? '').trim().toLowerCase();
        const mean = firstNum(r[8]);
        if (key && mean !== undefined) qaByModel.set(key, round(mean * 100, 2));
      }
    }

    type Entry = {
      rawName: string;
      conservative?: number;
      balanced?: number;
      aggressive?: number;
      balancedSharpe?: number;
      balancedReturn?: number;
      balancedMaxDd?: number;
      balancedVol?: number;
    };
    const byModel = new Map<string, Entry>();
    let profile: 'conservative' | 'balanced' | 'aggressive' | '' = '';

    for (const r of t2.rows.slice(1)) {
      const c0 = (r[0] ?? '').trim();
      if (/^Baselines$/i.test(c0)) break;

      let offset = 0;
      if (/^Conservative$/i.test(c0)) {
        profile = 'conservative';
        offset = 1;
      } else if (/^Balanced$/i.test(c0)) {
        profile = 'balanced';
        offset = 1;
      } else if (/^Aggressive$/i.test(c0)) {
        profile = 'aggressive';
        offset = 1;
      }
      if (!profile) continue;

      const rawName = (r[offset] ?? '').trim();
      const ceps = firstNum(r[offset + 6]);
      if (!rawName || ceps === undefined) continue;

      const key = rawName.toLowerCase();
      let entry = byModel.get(key);
      if (!entry) {
        entry = { rawName };
        byModel.set(key, entry);
      }
      entry[profile] = round(ceps * 100, 2);

      if (profile === 'balanced') {
        entry.balancedSharpe = firstNum(r[offset + 7]);
        entry.balancedReturn = firstNum(r[offset + 8]);
        entry.balancedMaxDd = firstNum(r[offset + 9]);
        entry.balancedVol = firstNum(r[offset + 10]);
      }
    }

    const out: LeaderboardRow[] = [];
    for (const [key, e] of byModel) {
      if (e.conservative === undefined || e.balanced === undefined || e.aggressive === undefined) continue;
      const model = guardSnapshot(MODEL_MAP[key] ?? e.rawName);
      const score = round((e.conservative + e.balanced + e.aggressive) / 3, 2);
      const metrics: Record<string, number> = {
        conservative: e.conservative,
        balanced: e.balanced,
        aggressive: e.aggressive,
      };
      const qa = qaByModel.get(key);
      if (qa !== undefined) metrics.qaMean = qa;
      if (e.balancedSharpe !== undefined) metrics.balancedSharpe = e.balancedSharpe;
      if (e.balancedReturn !== undefined) metrics.balancedReturn = e.balancedReturn;
      if (e.balancedMaxDd !== undefined) metrics.balancedMaxDd = e.balancedMaxDd;
      if (e.balancedVol !== undefined) metrics.balancedVol = e.balancedVol;

      out.push({ model, score, metrics });
    }
    return out;
  },
};

export default board;
