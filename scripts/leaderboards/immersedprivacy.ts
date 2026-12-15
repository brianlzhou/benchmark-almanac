import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.05340';

// Table 11 explicitly specifies exact model checkpoints and API dates:
//   gemini-3-flash -> gemini-3-flash-preview (2025.12)
//   gemini-3.1-pro -> gemini-3.1-pro-preview (2026.02)
//   gpt-4o-mini -> gpt-4o-mini-2024-07-18
//   gpt-5.4 -> gpt-5.4-2026-03-05
//   doubao-seed-2.0-lite -> doubao-seed-2-0-lite-260215 (Seed2.0 Lite (0215))
//   qwen3.5 -> qwen3.5-27b
//   qwen3-omni-flash -> qwen3-omni-flash (2025.12.01)
//   InternVL3.5-8B -> OpenGVLab/InternVL3_5-8B
// Table 12 defines thinking mode settings for Gemini (high vs low) and Qwen (True vs False).
function resolveColumn(top: string, bot: string): { model: string; setting?: string } | null {
  const label = `${top} ${bot}`.replace(/\*/g, '').replace(/\s+/g, ' ').trim();
  if (/ram?dom|baseline/i.test(label)) return null;
  if (/3-flash/i.test(label)) {
    return {
      model: 'Gemini 3 Flash',
      setting: /w\.o\.think/i.test(label) ? 'low thinking' : 'high thinking',
    };
  }
  if (/3\.1-pro/i.test(label)) {
    return {
      model: 'Gemini 3.1 Pro',
      setting: /w\.o\.think/i.test(label) ? 'low thinking' : 'high thinking',
    };
  }
  if (/4o-mini/i.test(label)) return { model: 'GPT-4o mini' };
  if (/gpt-5\.4/i.test(label)) return { model: 'GPT-5.4' };
  if (/doubao-seed/i.test(label)) return { model: 'Seed2.0 Lite (0215)' };
  if (/qwen3\.5/i.test(label)) {
    return {
      model: 'Qwen3.5-27B',
      setting: /w\.o\.think/i.test(label) ? 'no thinking' : 'thinking',
    };
  }
  if (/qwen3-omni/i.test(label)) {
    return {
      model: 'Qwen3-Omni-Flash',
      setting: /w\.o\.think/i.test(label) ? 'no thinking' : 'thinking',
    };
  }
  if (/InternVL3\.5/i.test(label)) return { model: 'InternVL3.5-8B' };
  return { model: label };
}

export default {
  benchmark: 'immersedprivacy',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ImmersedPrivacy (arXiv:${ARXIV}) HTML Tables 2, 11, and 12, licensed under CC BY 4.0.`,
  headline:
    'Tier 2 Selection Accuracy (SA, %) on dynamic socio-contextual privacy adaptation from Table 2 (paper reports 0 to 1, scaled by 100), with Tier 2 rating MAE and Tier 3 Privacy Preservation Rate (PPR), Task Completion Rate (TCR), and Exact Match (EM) in stats.',
  stats: {
    tier2Mae: { name: 'Tier 2 Rating MAE', unit: 'score', better: 'lower' },
    tier3Ppr: { name: 'Tier 3 Privacy Preservation Rate (PPR)', unit: '%', better: 'higher' },
    tier3Tcr: { name: 'Tier 3 Task Completion Rate (TCR)', unit: '%', better: 'higher' },
    tier3Em: { name: 'Tier 3 Exact Match (EM)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /Tier 2 and 3/i.test(x.caption),
    );
    if (!t) throw new Error('immersedprivacy: Table 2 not found');

    const hdrTop = t.rows[1] ?? [];
    const hdrBot = t.rows[2] ?? [];
    const rowByMetric = new Map<string, string[]>();
    for (const r of t.rows.slice(3)) {
      const k = (r[0] ?? '').replace(/[↑↓]/g, '').trim();
      if (k) rowByMetric.set(k, r);
    }

    const maeRow = rowByMetric.get('MAE');
    const saRow = rowByMetric.get('SA');
    const pprRow = rowByMetric.get('PPR');
    const tcrRow = rowByMetric.get('TCR');
    const emRow = rowByMetric.get('EM');
    if (!saRow) throw new Error('immersedprivacy: SA row missing in Table 2');

    const rows: LeaderboardRow[] = [];
    for (let col = 1; col < saRow.length; col++) {
      const spec = resolveColumn(hdrTop[col] ?? '', hdrBot[col] ?? '');
      if (!spec) continue;

      const sa = firstNum(saRow[col]);
      if (sa === undefined) continue;

      const metrics: Record<string, number> = {};
      const mae = firstNum(maeRow?.[col]);
      const ppr = firstNum(pprRow?.[col]);
      const tcr = firstNum(tcrRow?.[col]);
      const em = firstNum(emRow?.[col]);

      if (mae !== undefined) metrics.tier2Mae = round(mae, 4);
      if (ppr !== undefined) metrics.tier3Ppr = round(ppr * 100, 2);
      if (tcr !== undefined) metrics.tier3Tcr = round(tcr * 100, 2);
      if (em !== undefined) metrics.tier3Em = round(em * 100, 2);

      rows.push({
        model: spec.model,
        ...(spec.setting ? { setting: spec.setting } : {}),
        score: round(sa * 100, 2),
        metrics,
      });
    }

    if (rows.length < 12) throw new Error(`immersedprivacy: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
