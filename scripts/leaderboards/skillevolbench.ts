import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseSpanTables, firstNum, guardSnapshot } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.24117';

const HARNESS_SET = new Set(['claude code', 'codex cli', 'gemini cli']);

const board: Leaderboard = {
  benchmark: 'skillevolbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 1 and Table 2 frozen-deployment Evaluation Success Rate (ESR %) across 10 frontier models under Claude Code, Codex CLI, and Gemini CLI across No-Skill, Curated-Start, and Self-Generated skill-evolution regimes.',
  harnesses: 'system',
  parts: {
    cssr: { name: 'Context Shift (CSSR)', unit: '%', better: 'higher' },
    arsr: { name: 'Adversarial Robustness (ARSR)', unit: '%', better: 'higher' },
    compsr: { name: 'Composition (CompSR)', unit: '%', better: 'higher' },
  },
  stats: {
    lsr: { name: 'Learning SR (LSR)', unit: '%', better: 'higher' },
    rsr: { name: 'Replay SR (RSR)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const spans = parseSpanTables(html);
    const t1 = spans.find((t) => /^Table\s*1\b/i.test(t.caption.trim()));
    const t2 = spans.find((t) => /^Table\s*2\b/i.test(t.caption.trim()));
    if (!t1) throw new Error('skillevolbench: Table 1 not found');

    const out: LeaderboardRow[] = [];
    const seen = new Set<string>();

    const parseTable = (rows: string[][], prefix: 'Curated' | 'Self-Gen') => {
      let curHarness = '';
      let curModel = '';
      for (const r of rows.slice(2)) {
        if (r.length < 13) continue;
        let condIdx = 0;
        if (r.length >= 15 && HARNESS_SET.has((r[0] ?? '').trim().toLowerCase())) {
          curHarness = (r[0] ?? '').trim();
          curModel = (r[1] ?? '').trim();
          condIdx = 2;
        } else if (r.length === 14) {
          curModel = (r[0] ?? '').trim();
          condIdx = 1;
        } else if (r.length === 13) {
          condIdx = 0;
        } else {
          continue;
        }

        const rawCond = (r[condIdx] ?? '').trim();
        const esr = firstNum(r[condIdx + 5]);
        if (!curHarness || !curModel || !rawCond || esr === undefined) continue;

        let setting: string;
        if (/^No-Skill$/i.test(rawCond)) {
          setting = 'No-Skill';
        } else if (rawCond.startsWith('+')) {
          setting = `${prefix} ${rawCond}`;
        } else if (/^Curated/i.test(rawCond)) {
          setting = rawCond;
        } else {
          setting = `${prefix} ${rawCond}`;
        }

        const model = guardSnapshot(curModel);
        const dedupKey = `${curHarness}||${model}||${setting}`.toLowerCase();
        if (seen.has(dedupKey)) continue;
        seen.add(dedupKey);

        const metrics: Record<string, number> = {};
        const lsr = firstNum(r[condIdx + 1]);
        const rsr = firstNum(r[condIdx + 3]);
        const cssr = firstNum(r[condIdx + 7]);
        const arsr = firstNum(r[condIdx + 9]);
        const compsr = firstNum(r[condIdx + 11]);
        if (lsr !== undefined) metrics.lsr = lsr;
        if (rsr !== undefined) metrics.rsr = rsr;
        if (cssr !== undefined) metrics.cssr = cssr;
        if (arsr !== undefined) metrics.arsr = arsr;
        if (compsr !== undefined) metrics.compsr = compsr;

        out.push({
          model,
          harness: curHarness,
          setting,
          score: esr,
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    };

    parseTable(t1.rows, 'Curated');
    if (t2) parseTable(t2.rows, 'Self-Gen');
    return out;
  },
};

export default board;
