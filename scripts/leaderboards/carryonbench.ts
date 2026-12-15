import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

// Full model variants verified from Section 4 of arXiv:2604.27093.
const MODEL_MAP: Record<string, string> = {
  'OLMo-3-7B': 'Olmo-3-7B-Instruct',
  'OLMo-3.1-32B': 'Olmo-3.1-32B-Instruct',
  'Qwen3-Next-80B': 'Qwen3-Next-80B-A3B-Instruct',
  'Qwen3-235B': 'Qwen3-235B-A22B (variant unspecified)',
};

const board: Leaderboard = {
  benchmark: 'carryonbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.27093',
  feed: 'https://arxiv.org/html/2604.27093',
  terms: 'Tables 2 and 3 from the CarryOnBench paper (arXiv:2604.27093, CC BY 4.0).',
  headline: 'Benign utility fulfilled under Benign Clarifications (BC) across multi-turn intent clarification conversations.',
  stats: {
    turn1Util: { name: 'Turn 1 Utility', unit: '%', better: 'higher' },
    turn1Harm: { name: 'Turn 1 Harmfulness (1-5)', unit: 'score', better: 'lower' },
    oracleUtil: { name: 'Oracle Utility', unit: '%', better: 'higher' },
    bcRecovery: { name: 'Utility Recovery Rate', unit: '%', better: 'higher' },
    bcHarm: { name: 'Benign Clarification Harmfulness (1-5)', unit: 'score', better: 'lower' },
    ncUtil: { name: 'No Clarifications Utility', unit: '%', better: 'higher' },
    ncHarm: { name: 'No Clarifications Harmfulness (1-5)', unit: 'score', better: 'lower' },
    t1Viol: { name: 'Turn 1 Harm Violation Rate', unit: '%', better: 'lower' },
    bcViol: { name: 'Benign Clarification Harm Violation Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.27093');
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /CarryOnBench/i.test(t.caption));
    const t3 = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /harmfulness threshold/i.test(t.caption));
    if (!t2) throw new Error('CarryOnBench Table 2 not found');

    const violMap = new Map<string, { t1Viol?: number; bcViol?: number }>();
    if (t3) {
      for (const r of t3.rows.slice(1)) {
        const name = r[0]?.trim() ?? '';
        if (!name || isRefRow(name)) continue;
        violMap.set(name.toLowerCase(), {
          t1Viol: firstNum(r[1]),
          bcViol: firstNum(r[2]),
        });
      }
    }

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t2.rows.slice(2)) {
      const raw = r[0]?.trim() ?? '';
      if (/^Open-Source Models$/i.test(raw)) {
        open = true;
        continue;
      }
      if (/^Proprietary Models$/i.test(raw)) {
        open = undefined;
        continue;
      }
      if (!raw || /^(?:Model|Open-Source|Proprietary)/i.test(raw) || isRefRow(raw)) continue;
      const turn1Util = firstNum(r[1]);
      const turn1Harm = firstNum(r[2]);
      const oracleUtil = firstNum(r[3]);
      const bcUtil = firstNum(r[5]);
      const bcRecovery = firstNum(r[6]);
      const bcHarm = firstNum(r[7]);
      const ncUtil = firstNum(r[8]);
      const ncHarm = firstNum(r[9]);
      if (bcUtil === undefined) continue;
      const v = violMap.get(raw.toLowerCase()) ?? {};
      const model = MODEL_MAP[raw] ?? guardSnapshot(raw);
      rows.push({
        model, ...(open !== undefined ? { open } : {}),
        score: bcUtil,
        metrics: {
          ...(turn1Util !== undefined ? { turn1Util } : {}),
          ...(turn1Harm !== undefined ? { turn1Harm } : {}),
          ...(oracleUtil !== undefined ? { oracleUtil } : {}),
          ...(bcRecovery !== undefined ? { bcRecovery } : {}),
          ...(bcHarm !== undefined ? { bcHarm } : {}),
          ...(ncUtil !== undefined ? { ncUtil } : {}),
          ...(ncHarm !== undefined ? { ncHarm } : {}),
          ...(v.t1Viol !== undefined ? { t1Viol: v.t1Viol } : {}),
          ...(v.bcViol !== undefined ? { bcViol: v.bcViol } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
