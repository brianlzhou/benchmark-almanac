import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/NJU-LINK/IF-VidCap';
const FEED = 'https://raw.githubusercontent.com/NJU-LINK/IF-VidCap/main/README.md';

export default {
  benchmark: 'if-vidcap',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official IF-VidCap repository README (arXiv:2510.18726).',
  headline: 'Overall Instruction-level Satisfaction Rate (Overall ISR, higher is better) for instruction-following video captioning from the official IF-VidCap README, with Overall CSR and rule-based/open-ended splits in stats.',
  stats: {
    overallCsr: { name: 'Overall Constraint Satisfaction Rate (CSR)', unit: '%', better: 'higher' },
    ruleIsr: { name: 'Rule-based ISR', unit: '%', better: 'higher' },
    ruleCsr: { name: 'Rule-based CSR', unit: '%', better: 'higher' },
    openIsr: { name: 'Open-ended ISR', unit: '%', better: 'higher' },
    openCsr: { name: 'Open-ended CSR', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 6 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /Overall ISR/i.test(cleanCell(g[0]?.[2] ?? '')) && /Overall CSR/i.test(cleanCell(g[0]?.[3] ?? '')),
    );
    if (!t) throw new Error('if-vidcap: Overall Performance table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 4) continue;
      const base = cleanCell(r[0] ?? '').replace(/\s*\(Ours\)\s*$/i, '').trim();
      if (!base || isRefRow(base)) continue;
      const param = cleanCell(r[1] ?? '');
      const fullName = param && !/^-+$/.test(param) && !new RegExp(param.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(base)
        ? `${base}-${param}`
        : base;
      const score = firstNum(r[2]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const csr = firstNum(r[3]); if (csr !== undefined) metrics.overallCsr = csr;
      const ri = firstNum(r[4]); if (ri !== undefined) metrics.ruleIsr = ri;
      const rc = firstNum(r[5]); if (rc !== undefined) metrics.ruleCsr = rc;
      const oi = firstNum(r[6]); if (oi !== undefined) metrics.openIsr = oi;
      const oc = firstNum(r[7]); if (oc !== undefined) metrics.openCsr = oc;
      const size = param.match(/^(\d+(?:\.\d+)?)B$/);
      rows.push({ model: guardSnapshot(fullName), score, metrics, ...(size ? { params: Number(size[1]) } : {}) });
    }
    if (rows.length !== 6) throw new Error(`if-vidcap: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
