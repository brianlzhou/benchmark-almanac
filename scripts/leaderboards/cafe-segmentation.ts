// CAFE: official leaderboard on t-s-liang.github.io/CAFE/ (MIT license).
// Headline score is concept-grounded F1 (cgF1 Overall, %).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';

const URL = 'https://t-s-liang.github.io/CAFE/#Leaderboard';
const FEED = 'https://t-s-liang.github.io/CAFE/';

interface SplitNums {
  SM?: number;
  CC?: number;
  OC?: number;
  O?: number;
}
interface CafeEntry {
  name: string;
  type?: string;
  cgF1?: SplitNums;
  IL_MCC?: SplitNums;
  pmF1?: SplitNums;
  FPR?: SplitNums;
  AFPR?: SplitNums;
  ACSR?: SplitNums;
}

const board: Leaderboard = {
  benchmark: 'cafe-segmentation',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard published by the CAFE authors on GitHub Pages under the MIT license.',
  harnesses: 'system',
  parts: {
    sm: { name: 'Surface modification', group: 'Shift' },
    cc: { name: 'Context change', group: 'Shift' },
    oc: { name: 'Ontological change', group: 'Shift' },
  },
  stats: {
    il_mcc: { name: 'Image-level MCC', unit: 'score', better: 'higher' },
    pm_f1: { name: 'Positive-mask F1', unit: '%', better: 'higher' },
    fpr: { name: 'False positive rate', unit: '%', better: 'lower' },
    afpr: { name: 'Adversarial false positive rate', unit: '%', better: 'lower' },
    acsr: { name: 'Adversarial concept swap rate', unit: '%', better: 'lower' },
  },
  async fetch() {
    const html = await fetchText(FEED);
    const marker = 'const models =';
    const at = html.indexOf(marker);
    if (at < 0) throw new Error('CAFE: inline models array not found');
    const rawArr = html.slice(html.indexOf('[', at)).replace(/([:,\s-])\.(\d)/g, '$10.$2');
    const items = jsLiteral<CafeEntry[]>(rawArr, 0);
    if (!Array.isArray(items) || !items.length) throw new Error('CAFE: empty models array');

    const rows: LeaderboardRow[] = [];
    for (const it of items) {
      const score = it.cgF1?.O;
      if (typeof score !== 'number') continue;
      const metrics: Record<string, number> = {};
      if (typeof it.cgF1?.SM === 'number') metrics.sm = it.cgF1.SM;
      if (typeof it.cgF1?.CC === 'number') metrics.cc = it.cgF1.CC;
      if (typeof it.cgF1?.OC === 'number') metrics.oc = it.cgF1.OC;
      if (typeof it.IL_MCC?.O === 'number') metrics.il_mcc = it.IL_MCC.O;
      if (typeof it.pmF1?.O === 'number') metrics.pm_f1 = it.pmF1.O;
      if (typeof it.FPR?.O === 'number') metrics.fpr = it.FPR.O;
      if (typeof it.AFPR?.O === 'number') metrics.afpr = it.AFPR.O;
      if (typeof it.ACSR?.O === 'number') metrics.acsr = it.ACSR.O;

      // Agentic multi-model system pairing CAFE-SAM3 with GPT-5.5: preserve blend provenance.
      const agentMatch = it.name.match(/^(CAFE-SAM3)\s*\(([^)]+)\)$/);
      if (agentMatch) {
        rows.push({
          model: agentMatch[2].trim(),
          harness: agentMatch[1],
          models: [agentMatch[2].trim(), 'SAM 3'],
          score,
          metrics,
        });
      } else {
        rows.push({ model: it.name, score, metrics });
      }
    }
    if (!rows.length) throw new Error('CAFE: no valid rows');
    return rows;
  },
};

export default board;
