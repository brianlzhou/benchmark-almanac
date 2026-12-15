import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.05920';

const MODEL_ALIAS: Record<string, string> = {
  'Claude-4.6-Sonnet': 'Claude Sonnet 4.6',
};

const board: Leaderboard = {
  benchmark: 'asuka-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  harnesses: 'system',
  terms: 'Tables 1, 3, 4, and 5 from the Asuka-Bench paper (arXiv:2606.05920).',
  headline: 'Cumulative weighted Task Pass Rate (%) after Round 3 across OpenHands and Claude Code frameworks (Table 1).',
  parts: {
    presentation: { name: 'Presentation', group: 'Task type', note: 'Round 3 cumulative weighted Task Pass Rate on presentation tasks (Table 4)' },
    functionality: { name: 'Functionality', group: 'Task type', note: 'Round 3 cumulative weighted Task Pass Rate on functionality tasks (Table 4)' },
    robustness: { name: 'Robustness', group: 'Task type', note: 'Round 3 cumulative weighted Task Pass Rate on robustness tasks (Table 4)' },
  },
  stats: {
    evalTokensM: { name: 'Evaluation tokens', unit: 'millions', note: 'Total input and output tokens for three rounds of DAG evaluation under Claude Code (Table 3).' },
    pcr: { name: 'Project Completion Rate', unit: '%', better: 'higher', note: 'Percentage of web projects passing all required criteria (Table 1)' },
    r1: { name: 'Round 1 Task Pass Rate', unit: '%', better: 'higher', note: 'Weighted Task Pass Rate after Round 1 (Table 1)' },
    r2: { name: 'Round 2 Task Pass Rate', unit: '%', better: 'higher', note: 'Cumulative weighted Task Pass Rate after Round 2 (Table 1)' },
    criteria: { name: 'Criteria Pass Rate', unit: '%', better: 'higher', note: 'Cumulative weighted Criteria Pass Rate after Round 3 (Table 1)' },
    fixRateR2: { name: 'Round 2 Task Fix Rate', unit: '%', better: 'higher', note: 'Share of Round 1 failed tasks fixed in Round 2 (Table 5)' },
    fixRateR3: { name: 'Round 3 Task Fix Rate', unit: '%', better: 'higher', note: 'Share of Round 2 failed tasks fixed in Round 3 (Table 5)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t1 = tables.find((t) => /Table\s*1\b/i.test(t.caption) && /Asuka-Bench/i.test(t.caption));
    if (!t1) throw new Error('asuka-bench: Table 1 not found');

    const t3 = tables.find((t) => /Table\s*3\b/.test(t.caption) && /Claude Code/.test(t.caption)
      && t.rows[0]?.[9] === 'Eval Tokens' && t.rows[1]?.[9] === '(M)');
    const dag = t3?.rows.filter((r) => r[0] === 'DAG') ?? [];

    const t4 = tables.find((t) => /Table\s*4\b/i.test(t.caption) && /Per-task-type/i.test(t.caption));
    const typeMap = new Map<string, { pres?: number; func?: number; rob?: number }>();
    if (t4) {
      let fw = '';
      for (const r of t4.rows.slice(1)) {
        if (r[0]?.trim()) fw = r[0].trim();
        const m = r[1]?.trim() ?? '';
        if (!fw || !m) continue;
        typeMap.set(`${fw.toLowerCase()}|${m.toLowerCase()}`, {
          pres: firstNum(r[2]),
          func: firstNum(r[3]),
          rob: firstNum(r[4]),
        });
      }
    }

    const t5 = tables.find((t) => /Table\s*5\b/i.test(t.caption) && /Per-round fix rates/i.test(t.caption));
    const fixMap = new Map<string, { r2?: number; r3?: number }>();
    if (t5) {
      let fw = '';
      for (const r of t5.rows.slice(2)) {
        if (r[0]?.trim()) fw = r[0].trim();
        const m = r[1]?.trim() ?? '';
        if (!fw || !m) continue;
        fixMap.set(`${fw.toLowerCase()}|${m.toLowerCase()}`, {
          r2: firstNum(r[2]),
          r3: firstNum(r[3]),
        });
      }
    }

    const rows: LeaderboardRow[] = [];
    let curFw = '';
    for (const r of t1.rows.slice(2)) {
      if (r[0]?.trim()) curFw = r[0].trim();
      const raw = r[1]?.trim() ?? '';
      if (!curFw || !raw || isRefRow(raw)) continue;
      const pcr = firstNum(r[2]);
      const r1 = firstNum(r[3]);
      const r2 = firstNum(r[4]);
      const r3 = firstNum(r[5]);
      const crit = firstNum(r[6]);
      if (r3 === undefined) continue;

      const metrics: Record<string, number> = {};
      if (pcr !== undefined) metrics.pcr = round(pcr);
      if (r1 !== undefined) metrics.r1 = round(r1);
      if (r2 !== undefined) metrics.r2 = round(r2);
      if (crit !== undefined) metrics.criteria = round(crit);

      // Flat rows and OpenHands runs use other protocols.
      const match = curFw === 'Claude Code' ? dag.filter((d) => d[1] === raw && firstNum(d[2]) === pcr
        && firstNum(d[3]) === r3 && firstNum(d[4]) === crit) : [];
      if (match.length === 1 && /^\d+(?:\.\d+)?$/.test(match[0][9])) metrics.evalTokensM = Number(match[0][9]);

      const jk = `${curFw.toLowerCase()}|${raw.toLowerCase()}`;
      const tp = typeMap.get(jk);
      if (tp?.pres !== undefined) metrics.presentation = round(tp.pres);
      if (tp?.func !== undefined) metrics.functionality = round(tp.func);
      if (tp?.rob !== undefined) metrics.robustness = round(tp.rob);
      const fx = fixMap.get(jk);
      if (fx?.r2 !== undefined) metrics.fixRateR2 = round(fx.r2);
      if (fx?.r3 !== undefined) metrics.fixRateR3 = round(fx.r3);

      const mapped = MODEL_ALIAS[raw] ?? guardSnapshot(raw);
      rows.push({
        model: mapped,
        harness: curFw,
        score: round(r3),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
