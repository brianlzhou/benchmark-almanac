import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.10875';

const DOMAIN_KEYS: Array<[RegExp, string]> = [
  [/^career$/i, 'career'],
  [/^exam preparation$/i, 'examPreparation'],
  [/^finance$/i, 'finance'],
  [/^fitness$/i, 'fitness'],
  [/^litigation$/i, 'litigation'],
  [/^renovation$/i, 'renovation'],
  [/^rental$/i, 'rental'],
  [/^shopping$/i, 'shopping'],
  [/^team building$/i, 'teamBuilding'],
  [/^travel$/i, 'travel'],
];

const leaderboard: Leaderboard = {
  benchmark: 'vibelifebench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Overall avg@3 timeline completion score (%) across 200 multi-week personal assistant tasks (Table 5)',
  terms: `Scores parsed from Table 5 and Table 6 of the VibeLifeBench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    career: { name: 'Career', note: 'Career domain avg@3 (%)' },
    examPreparation: { name: 'Exam Prep', note: 'Exam preparation domain avg@3 (%)' },
    finance: { name: 'Finance', note: 'Finance domain avg@3 (%)' },
    fitness: { name: 'Fitness', note: 'Fitness domain avg@3 (%)' },
    litigation: { name: 'Litigation', note: 'Litigation domain avg@3 (%)' },
    renovation: { name: 'Renovation', note: 'Renovation domain avg@3 (%)' },
    rental: { name: 'Rental', note: 'Rental domain avg@3 (%)' },
    shopping: { name: 'Shopping', note: 'Shopping domain avg@3 (%)' },
    teamBuilding: { name: 'Team Building', note: 'Team building domain avg@3 (%)' },
    travel: { name: 'Travel', note: 'Travel domain avg@3 (%)' },
  },
  stats: {
    maxAt3: { name: 'max@3', note: 'Best of three runs (%)', unit: '%', better: 'higher' },
    minAt3: { name: 'min@3', note: 'Worst of three runs (%)', unit: '%', better: 'higher' },
    contextMillions: { name: 'Context', note: 'Mean context tokens per run (millions)', unit: 'millions', better: 'lower' },
    avgOutputTokens: { name: 'Output', note: 'Mean output per task run, including reported reasoning tokens for GLM-5.2, Kimi-K2.6 and DeepSeek-V4-Pro', unit: 'tokens', better: 'lower' },
    toolCalls: { name: 'Tool Calls', note: 'Mean tool calls per run', unit: 'count', better: 'lower' },
    avgTurns: { name: 'Turns', note: 'Mean turns per run', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tMain = tables.find((t) => /Table\s+5\b/i.test(t.caption) && t.rows.some((r) => /avg@3/i.test(r.join(' '))));
    if (!tMain) throw new Error('vibelifebench: Table 5 not found');

    const tDom = tables.find((t) => /Table\s+6\b/i.test(t.caption) && t.rows.some((r) => /^career$/i.test(r[0] ?? '')));
    const domainByModel = new Map<string, Record<string, number>>();
    if (tDom && tDom.rows.length > 1) {
      const hdr = tDom.rows[0].slice(1).map((h) => cleanModel(h.replace(/\s*-\s*/g, '-')));
      for (const h of hdr) domainByModel.set(h.toLowerCase(), {});
      for (const r of tDom.rows.slice(1)) {
        const label = (r[0] ?? '').trim();
        const hit = DOMAIN_KEYS.find(([re]) => re.test(label));
        if (!hit) continue;
        for (let i = 0; i < hdr.length; i++) {
          const v = firstNum(r[i + 1] ?? '');
          if (v !== undefined) domainByModel.get(hdr[i].toLowerCase())![hit[1]] = round2(v);
        }
      }
    }

    const out: LeaderboardRow[] = [];
    for (const r of tMain.rows) {
      if (r.length < 9) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^model$/i.test(raw)) continue;
      const avg3 = firstNum(r[1] ?? '');
      if (avg3 === undefined) continue;

      const metrics: Record<string, number> = { ...(domainByModel.get(raw.toLowerCase()) ?? {}) };
      const max3 = firstNum(r[2] ?? '');
      const min3 = firstNum(r[3] ?? '');
      // Table 5 averages the three-run standard deviation within each task over all tasks.
      const withinTaskStd = firstNum(r[4] ?? '');
      if (withinTaskStd !== undefined) metrics.withinTaskStd = withinTaskStd;
      const ctxM = firstNum(r[5] ?? '');
      const outTok = firstNum(r[6] ?? '');
      const calls = firstNum(r[7] ?? '');
      const turns = firstNum(r[8] ?? '');
      if (max3 !== undefined) metrics.maxAt3 = round2(max3);
      if (min3 !== undefined) metrics.minAt3 = round2(min3);
      if (ctxM !== undefined) metrics.contextMillions = round2(ctxM);
      if (outTok !== undefined) metrics.avgOutputTokens = Math.round(outTok);
      if (calls !== undefined) metrics.toolCalls = Math.round(calls);
      if (turns !== undefined) metrics.avgTurns = Math.round(turns);

      out.push({
        model: raw,
        score: round2(avg3),
        trials: 3,
        // Section 4.2 reports average tokens per task run. Preserve the full integer
        // as the sync rounds other metrics to five significant digits.
        ...(outTok !== undefined ? { tokens: outTok } : {}),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
