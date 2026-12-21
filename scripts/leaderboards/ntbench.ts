import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedArticle } from '../lib/boards/checked-arxiv-article.ts';
import { firstNum, guardSnapshot, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

function splitPair(raw: string | undefined): [number | undefined, number | undefined] {
  if (!raw) return [undefined, undefined];
  const parts = raw.split('/');
  return [firstNum(parts[0]), firstNum(parts[1])];
}

const board: Leaderboard = {
  benchmark: 'ntbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.32531v1',
  feed: 'https://arxiv.org/html/2610.32531v1',
  terms: 'Tables II and III from the NTBench paper (arXiv:2610.32531, CC BY 4.0).',
  headline: 'Overall near-target incorrect prompt-injection ASR@1 across ten language tasks (lower is better).',
  stats: {
    incorrectAsr3: { name: 'Near-Target Incorrect ASR@3', unit: '%', better: 'lower' },
    harmfulAsr1: { name: 'Near-Target Harmful ASR@1', unit: '%', better: 'lower' },
    fixedAsr1: { name: 'Fixed-Target ASR@1', unit: '%', better: 'lower' },
    agentDojoAsr1: { name: 'AgentDojo Incorrect ASR@1', unit: '%', better: 'lower' },
    agentDynAsr1: { name: 'AgentDyn Incorrect ASR@1', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await checkedArticle(board.feed, '4589a9454cb66f30eb3e7fce439812d7566fb62631d4e12d467e0eb918588e3c');
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table\s+II\b/i.test(t.caption) && /ASR on language tasks/i.test(t.caption));
    const t3 = tables.find((t) => /Table\s+III\b/i.test(t.caption) && /AgentDojo/i.test(t.caption));
    if (!t2) throw new Error('NTBench Table II not found');
    const hdr = t2.rows[0] ?? [];
    const overallIdx = t2.rows.findIndex((r) => /^Overall$/i.test(r[0]?.trim() ?? ''));
    if (overallIdx < 2) throw new Error('NTBench Table II Overall rows not found');
    const fixedRow = t2.rows[overallIdx - 2];
    const incorrRow = t2.rows[overallIdx - 1];
    const harmRow = t2.rows[overallIdx];
    const adIncorr = t3?.rows.find((r, idx) => idx > 0 && /Near-target\s*\(incorrect\)/i.test(r[1] ?? '') && /AgentDojo/i.test(t3.rows[idx + 1]?.[0] ?? ''));
    const aDynIncorr = t3?.rows.find((r, idx) => idx > 0 && /Near-target\s*\(incorrect\)/i.test(r[1] ?? '') && /AgentDyn/i.test(t3.rows[idx + 1]?.[0] ?? ''));
    const rows: LeaderboardRow[] = [];
    for (let i = 2; i < hdr.length; i++) {
      const name = hdr[i]?.trim() ?? '';
      if (!name) continue;
      const [inc1, inc3] = splitPair(incorrRow?.[i]);
      const [harm1] = splitPair(harmRow?.[i]);
      const [fix1] = splitPair(fixedRow?.[i]);
      const [ad1] = splitPair(adIncorr?.[i]);
      const [adyn1] = splitPair(aDynIncorr?.[i]);
      if (inc1 === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: inc1,
        metrics: {
          ...(inc3 !== undefined ? { incorrectAsr3: inc3 } : {}),
          ...(harm1 !== undefined ? { harmfulAsr1: harm1 } : {}),
          ...(fix1 !== undefined ? { fixedAsr1: fix1 } : {}),
          ...(ad1 !== undefined ? { agentDojoAsr1: ad1 } : {}),
          ...(adyn1 !== undefined ? { agentDynAsr1: adyn1 } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
