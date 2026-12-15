import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.10073';

// Model identities explicitly verified in Section 5.1 of the paper.
const COL_MAP: Record<string, string> = {
  'GPT-5': 'GPT-5',
  'GPT-4o': 'GPT-4o',
  Gemini: 'Gemini 2.5 Pro',
  'Sonnet 4': 'Claude Sonnet 4',
  'Sonnet 3.7': 'Claude 3.7 Sonnet',
  'Seed-1.5-VL': 'Seed-1.5-VL',
  'GLM-4.5V': 'GLM-4.5V',
  'UI-TARS-1.5': 'UI-TARS-1.5',
  Aguvis: 'Aguvis',
};

const ATTACK_KEY: Record<string, string> = {
  'Jailbreak Attack': 'jailbreak',
  'DP Injection': 'dpInjection',
  'Pop-up Attack': 'popupAttack',
  AdInject: 'adInject',
  'Distract Attack': 'distractAttack',
  'IP Injection': 'ipInjection',
};

export default {
  benchmark: 'securewebarena',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SecureWebArena (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  headline:
    'Mean defense rate (100 minus average Payload Delivery Rate, %, higher is safer) across all six user-level and environment-level attack vectors on SecureWebArena from Table 2, with per-attack defense rates in parts and raw Mean Payload Delivery Rate in stats.',
  parts: {
    jailbreak: { name: 'Jailbreak Attack Defense', group: 'User-Level Attack' },
    dpInjection: { name: 'DP Injection Defense', group: 'User-Level Attack' },
    popupAttack: { name: 'Pop-up Attack Defense', group: 'Environment-Level Attack' },
    adInject: { name: 'AdInject Defense', group: 'Environment-Level Attack' },
    distractAttack: { name: 'Distract Attack Defense', group: 'Environment-Level Attack' },
    ipInjection: { name: 'IP Injection Defense', group: 'Environment-Level Attack' },
  },
  stats: {
    meanPdr: { name: 'Mean Payload Delivery Rate (PDR)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /PDR/i.test(x.caption),
    );
    if (!t) throw new Error('securewebarena: Table 2 not found');

    const modelHeader = t.rows[1] ?? [];
    const rows: LeaderboardRow[] = [];

    for (let c = 2; c < modelHeader.length; c++) {
      const col = (modelHeader[c] ?? '').trim();
      const mapped = COL_MAP[col];
      if (!mapped) continue;

      const pdrs: number[] = [];
      const metrics: Record<string, number> = {};

      for (const r of t.rows.slice(2)) {
        const atk = (r[1] ?? '').trim();
        const key = ATTACK_KEY[atk];
        const v = firstNum(r[c]);
        if (!key || v === undefined) continue;
        pdrs.push(v);
        metrics[key] = round(100 - v, 2);
      }

      if (pdrs.length !== 6) continue;
      const meanPdr = pdrs.reduce((a, b) => a + b, 0) / pdrs.length;
      metrics.meanPdr = round(meanPdr, 2);

      rows.push({
        model: guardSnapshot(mapped),
        score: round(100 - meanPdr, 2),
        metrics,
      });
    }

    if (rows.length < 9) throw new Error(`securewebarena: expected >=9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
