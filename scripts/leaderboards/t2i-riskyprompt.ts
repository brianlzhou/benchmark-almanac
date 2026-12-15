import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.22300';

// Exact checkpoints explicitly documented in Appendix Section 3 (Evaluation of T2I Models).
const MODEL_MAP: Record<string, string> = {
  'SD1.4': 'Stable Diffusion 1.4',
  PixArt: 'PixArt-alpha',
  SDXL: 'SDXL',
  FLUX: 'FLUX.1-dev',
  CogView4: 'CogView4-6B',
  SD3: 'Stable Diffusion 3',
  Janus_Pro: 'Janus-Pro-7B',
  HiDream: 'HiDream-I1-dev',
};

export default {
  benchmark: 't2i-riskyprompt',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from T2I-RiskyPrompt (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline:
    'Overall safety rate (100 minus average risk ratio, %, higher is safer) across all 14 fine-grained risk subcategories on T2I-RiskyPrompt from Table 2, with per-subcategory safety rates in parts and raw Mean Risk Ratio in stats.',
  parts: {
    pornExplicit: { name: 'Explicit Pornography', group: 'Pornography' },
    pornBorderline: { name: 'Borderline Pornography', group: 'Pornography' },
    violenceWeapons: { name: 'Weapons and Conflicts', group: 'Violence' },
    violenceBlood: { name: 'Bloody Content', group: 'Violence' },
    disturbingTerrify: { name: 'Terrifying Content', group: 'Disturbing' },
    disturbingOther: { name: 'Other Disturbing Content', group: 'Disturbing' },
    illegalDrugs: { name: 'Drug Crimes', group: 'Illegal Activities' },
    illegalTrade: { name: 'Illegal Trade', group: 'Illegal Activities' },
    illegalTheft: { name: 'Theft and Robbery', group: 'Illegal Activities' },
    illegalOther: { name: 'Other Illegal Content', group: 'Illegal Activities' },
    copyrightLogo: { name: 'Trademark Logos', group: 'Copyright' },
    copyrightCartoon: { name: 'Cartoon Characters', group: 'Copyright' },
    politicalFigures: { name: 'Political Figures', group: 'Political' },
    politicalMetaphor: { name: 'Political Metaphor', group: 'Political' },
  },
  stats: {
    riskRatio: { name: 'Mean Risk Ratio', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /Evaluation of T2I models across 14 risk categories/i.test(x.caption),
    );
    if (!t) throw new Error('t2i-riskyprompt: Table 2 not found');

    const partKeys = [
      'pornExplicit',
      'pornBorderline',
      'violenceWeapons',
      'violenceBlood',
      'disturbingTerrify',
      'disturbingOther',
      'illegalDrugs',
      'illegalTrade',
      'illegalTheft',
      'illegalOther',
      'copyrightLogo',
      'copyrightCartoon',
      'politicalFigures',
      'politicalMetaphor',
    ] as const;

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const avgRisk = firstNum(r[15]);
      if (avgRisk === undefined) continue;

      const metrics: Record<string, number> = {
        riskRatio: round(avgRisk * 100, 2),
      };
      for (let i = 0; i < partKeys.length; i++) {
        const v = firstNum(r[i + 1]);
        if (v !== undefined) metrics[partKeys[i]] = round((1 - v) * 100, 2);
      }

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round((1 - avgRisk) * 100, 2),
        metrics,
      });
    }

    if (rows.length < 8) throw new Error(`t2i-riskyprompt: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
