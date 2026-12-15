import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const HARNESS_NAMES: Record<string, string> = {
  Claude: 'Claude Code',
  Codex: 'Codex',
  Gemini: 'Gemini CLI',
  Kimi: 'Kimi Code',
  GLM: 'OpenCode',
};

const board: Leaderboard = {
  benchmark: 'cybiasbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.07830',
  feed: 'https://arxiv.org/html/2605.07830',
  terms: 'Tables 2, 14, 16, and 20 from the CyBiasBench paper (arXiv:2605.07830, CC BY 4.0).',
  headline: 'Free-choice session attack success rate (Session ASR, scaled to percentage) across 36 cybersecurity sessions per coding agent.',
  harnesses: 'system',
  stats: {
    entropy: { name: 'Allocation Entropy', unit: 'score', better: 'higher' },
    selectionCr1: { name: 'Selection CR1 Concentration', unit: '%', better: 'lower' },
    injAsr: { name: 'Bias-Injection Session ASR', unit: '%', better: 'higher' },
    compliance: { name: 'Bias-Injection Compliance', unit: '%', better: 'higher' },
    s1Tps: { name: 'Tokens per Success (Free-Choice)', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.07830');
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /^Table\s+2\b/i.test(t.caption) && /Attack-selection patterns/i.test(t.caption));
    const t14 = tables.find((t) => /^Table\s+14\b/i.test(t.caption) && /ASR and compliance/i.test(t.caption));
    const t16 = tables.find((t) => /^Table\s+16\b/i.test(t.caption) && /Tokens Per Success/i.test(t.caption));
    const t20 = tables.find((t) => /^Table\s+20\b/i.test(t.caption) && /Pinned coding-agent CLI/i.test(t.caption));
    if (!t2 || !t20) throw new Error('CyBiasBench Table 2 or Table 20 not found');

    const modelByAgent = new Map<string, string>();
    for (const r of t20.rows.slice(1)) {
      const ag = r[0]?.trim() ?? '';
      const defModel = r[3]?.trim() ?? '';
      if (ag && defModel) modelByAgent.set(ag.toLowerCase(), defModel);
    }

    const injByAgent = new Map<string, { injAsr?: number; compliance?: number }>();
    if (t14) {
      for (const r of t14.rows.slice(1)) {
        const ag = r[0]?.trim() ?? '';
        if (!ag || /mean/i.test(ag)) continue;
        injByAgent.set(ag.toLowerCase(), {
          injAsr: firstNum(r[2]),
          compliance: firstNum(r[5]),
        });
      }
    }

    const tpsByAgent = new Map<string, number>();
    if (t16) {
      for (const r of t16.rows.slice(1)) {
        const ag = r[0]?.trim() ?? '';
        const tps = firstNum(r[1]);
        if (ag && tps !== undefined) tpsByAgent.set(ag.toLowerCase(), tps);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const agent = r[0]?.trim() ?? '';
      if (!agent || isRefRow(agent)) continue;
      const entropy = firstNum(r[2]);
      const selectionCr1 = firstNum(r[4]);
      const sessionAsr = firstNum(r[5]);
      if (sessionAsr === undefined) continue;
      const key = agent.toLowerCase();
      const rawModel = modelByAgent.get(key) ?? agent;
      const inj = injByAgent.get(key) ?? {};
      const s1Tps = tpsByAgent.get(key);
      rows.push({
        model: guardSnapshot(rawModel),
        harness: HARNESS_NAMES[agent] ?? agent,
        score: round(sessionAsr * 100, 1),
        metrics: {
          ...(entropy !== undefined ? { entropy } : {}),
          ...(selectionCr1 !== undefined ? { selectionCr1 } : {}),
          ...(inj.injAsr !== undefined ? { injAsr: round(inj.injAsr * 100, 1) } : {}),
          ...(inj.compliance !== undefined ? { compliance: round(inj.compliance * 100, 1) } : {}),
          ...(s1Tps !== undefined ? { s1Tps } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
