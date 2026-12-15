import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2612.01475';

export default {
  benchmark: 'personarobotbench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PersonaRobotBench (arXiv:${ARXIV}) HTML Tables 3, 11, 12 and 14.`,
  headline: 'PersonaRobotBench Stage 2 strict persona-conditioned execution success rate (Rule A %) in NVIDIA Isaac Sim across 100 daily tasks from Table 3.',
  stats: {
    seedsPerPersona: { name: 'Seeds per persona', unit: 'count' },
    plannedTrials: { name: 'Planned trials', unit: 'count' },
    ruleAGap: { name: 'Rule A persona gap (pp)', unit: 'score', note: 'Table 11 reports the mean within-task range in percentage points with task-cluster bootstrap 95% limits.' },
    ruleBGap: { name: 'Rule B persona gap (pp)', unit: 'score' },
    blockedNull: { name: 'Seed-blocked null gap (pp)', unit: 'score', note: 'The matched-seed null distribution in Table 11 covers three planners with seed-level outcomes.' },
    blockedHolmP: { name: 'Seed-blocked Holm p', unit: 'score' },
    ruleB: { name: 'Rule B process success rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 3\b/i.test(x.caption) && /Rule A/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('personarobotbench: Table 3 not found');

    const scored = tables.find((x) => /^Table 11\b/.test(x.caption) && x.rows[0][1] === 'Scored / Planned trials');
    const gaps = tables.find((x) => /^Table 11\b/.test(x.caption) && x.rows[0][2] === 'Bootstrap 95% interval (pp)');
    const seeds = tables.find((x) => /^Table 12\b/.test(x.caption) && x.rows[0][1] === 'Seeds/persona');
    const coverage = tables.find((x) => /^Table 14\b/.test(x.caption) && x.rows[0][1] === 'Trials');
    if (!scored || !gaps || !seeds || !coverage) throw new Error('personarobotbench: missing cohort tables');
    const short: Record<string, string> = {
      'GPT-6-Astra': 'Astra', 'DeepSeek V4.1 Flash': 'DeepSeek', 'Gemini 4 Argon': 'Gemini',
      'Opus 5.5 / CLI': 'Opus', 'Fable 5.2': 'Fable',
    };
    function unique(rows: string[][], key: string) {
      const matched = rows.filter(([label]) => label === key);
      if (matched.length !== 1) throw new Error('personarobotbench: check cohort ' + key);
      return matched[0];
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      let name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      let harness: string | undefined;
      if (name.includes('/')) {
        const [m, h] = name.split('/');
        name = m.trim();
        harness = /^CLI$/i.test(h.trim()) ? 'Claude Code' : h.trim();
      }
      if (/^(?:Opus|Sonnet|Haiku|Fable)\s+[\d.]+$/i.test(name)) name = `Claude ${name}`;
      const ruleA = firstNum(r[3]);
      if (ruleA === undefined) continue;
      const eff = (r[1] ?? '').trim();
      const setting = eff ? `${eff.replace(/\.$/, '').toLowerCase()} effort` : undefined;
      const ruleB = firstNum(r[4]);
      const policy = short[r[0]];
      const cohort = policy === 'Astra' && eff === 'High' ? 'Astra High, 10 seeds (pooled)' : r[0];
      const trials = Number(r[2].replace(/,/g, ''));
      const counts = unique(scored.rows, cohort);
      const gap = unique(gaps.rows, cohort);
      const seed = unique(seeds.rows, policy);
      const n = counts[1].replace(/,/g, '').match(/^(\d+) \/ (\d+)$/);
      const ci = gap[2].match(/^(\d+\.\d+)-(\d+\.\d+)$/);
      const blocked = gap[3].match(/^(\d+\.\d+) \((\d+\.\d+)-(\d+\.\d+)\) \/ (\d+\.\d+)$/);
      const [gapA, gapB] = r[5].split(' / ').map(Number);
      if (!n || !ci || !Number.isFinite(gapB) || Number(n[1]) !== trials || firstNum(counts[2]) !== ruleA ||
          Number(gap[1]) !== gapA || Number(seed[2]) !== gapA || !/^\d+$/.test(seed[1]) ||
          firstNum(unique(coverage.rows, policy)[1]) !== trials || (!blocked && gap[3] !== 'unpaired reference only'))
        throw new Error('personarobotbench: inconsistent cohort ' + cohort);
      const metrics: Record<string, number> = {
        plannedTrials: Number(n[2]), seedsPerPersona: Number(seed[1]),
        ruleAGap: gapA, ruleAGapLow: Number(ci[1]), ruleAGapHigh: Number(ci[2]), ruleBGap: gapB,
      };
      if (ruleB !== undefined) metrics.ruleB = round(ruleB, 2);
      // The matched-seed null is distinct from the observed gap and the unpaired Table 12 reference.
      if (blocked) {
        metrics.blockedNull = Number(blocked[1]);
        metrics.blockedNullLow = Number(blocked[2]);
        metrics.blockedNullHigh = Number(blocked[3]);
        metrics.blockedHolmP = Number(blocked[4]);
      }
      rows.push({
        model: guardSnapshot(name),
        score: round(ruleA, 2),
        ...(harness ? { harness } : {}),
        ...(setting ? { setting } : {}),
        trials,
        metrics,
      });
    }
    if (rows.length < 4) throw new Error(`personarobotbench: expected >=4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
