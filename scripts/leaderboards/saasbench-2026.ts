import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.17526';

function mapModel(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  const key = s.toLowerCase();
  if (key === 'gpt-5.4') return { model: 'gpt-5.4-2026-03-05', setting: 'xhigh' };
  if (key === 'glm 5.1') return { model: 'GLM-5.1' };
  if (key === 'qwen 3.6 plus') return { model: 'Qwen3.6-Plus' };
  return { model: s };
}

function parseMinutes(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  let total = 0;
  let matched = false;
  const hM = raw.match(/(\d+(?:\.\d+)?)\s*h/i);
  const mM = raw.match(/(\d+(?:\.\d+)?)\s*m/i);
  const sM = raw.match(/(\d+(?:\.\d+)?)\s*s/i);
  if (hM) { total += Number(hM[1]) * 60; matched = true; }
  if (mM) { total += Number(mM[1]); matched = true; }
  if (sM) { total += Number(sM[1]) / 60; matched = true; }
  return matched ? round(total, 2) : undefined;
}

const board: Leaderboard = {
  benchmark: 'saasbench-2026',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 2 overall Pass@1 (%) across 30 full-stack enterprise SaaS tasks under OpenHands and Claude Code agent harnesses, paired with six SaaS domain scores, node coverage, and Table 4 OpenHands execution cost metrics.',
  harnesses: 'system',
  parts: {
    cg: { name: 'Customer & Growth', unit: '%', better: 'higher' },
    pc: { name: 'Product & Collaboration', unit: '%', better: 'higher' },
    cf: { name: 'Commerce & Finance', unit: '%', better: 'higher' },
    dci: { name: 'Data, Cloud & Infra', unit: '%', better: 'higher' },
    si: { name: 'Security & Identity', unit: '%', better: 'higher' },
    dw: { name: 'Developer Workflows', unit: '%', better: 'higher' },
  },
  stats: {
    nodeCov: { name: 'Validation Node Coverage', unit: '%', better: 'higher' },
    steps: { name: 'Mean Steps', unit: 'count', better: 'lower' },
    tokensM: { name: 'Mean Tokens (M)', unit: 'millions', better: 'lower' },
    runtimeMin: { name: 'Mean Runtime', unit: 'minutes', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /^Table\s*2\b/i.test(t.caption.trim()));
    if (!t2) throw new Error('saasbench-2026: Table 2 not found');
    const t4 = tables.find((t) => /^Table\s*4\b/i.test(t.caption.trim()));

    const ohEff = new Map<string, { steps?: number; tokensM?: number; runtimeMin?: number }>();
    if (t4) {
      for (const r of t4.rows.slice(1)) {
        const key = (r[0] ?? '').trim().toLowerCase();
        if (!key) continue;
        ohEff.set(key, {
          steps: firstNum(r[2]),
          tokensM: firstNum(r[3]),
          runtimeMin: parseMinutes(r[4]),
        });
      }
    }

    const out: LeaderboardRow[] = [];
    let currentHarness = '';
    for (const r of t2.rows.slice(2)) {
      const c0 = (r[0] ?? '').trim();
      if (/^(?:OpenHands|Claude\s+Code)$/i.test(c0)) {
        currentHarness = c0;
        continue;
      }
      if (!currentHarness || !c0) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;

      const { model, setting } = mapModel(c0);
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['nodeCov', 2], ['cg', 3], ['pc', 4], ['cf', 5], ['dci', 6], ['si', 7], ['dw', 8],
      ];
      for (const [k, ci] of cols) {
        const v = firstNum(r[ci]);
        if (v !== undefined) metrics[k] = v;
      }
      if (/^OpenHands$/i.test(currentHarness)) {
        const eff = ohEff.get(c0.toLowerCase());
        if (eff?.steps !== undefined) metrics.steps = eff.steps;
        if (eff?.tokensM !== undefined) metrics.tokensM = eff.tokensM;
        if (eff?.runtimeMin !== undefined) metrics.runtimeMin = eff.runtimeMin;
      }

      out.push({
        model,
        harness: currentHarness,
        ...(setting ? { setting } : {}),
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
