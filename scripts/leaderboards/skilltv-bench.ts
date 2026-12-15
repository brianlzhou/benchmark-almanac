import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.05573';

const leaderboard: Leaderboard = {
  benchmark: 'skilltv-bench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Trajectory verification F1 (%) on the SkillTV-Bench evaluation set (Table 2)',
  terms: `Scores parsed from Tables 2 to 5 of the SkillTV-Bench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  stats: {
    selectionSuccess10: { name: 'Selection success@10', unit: '%', better: 'higher', note: 'Table 5, mean success when selecting from ten rollouts.' },
    selectionDelta: { name: 'Selection gain', unit: '%', better: 'higher', note: 'Table 5, percentage points relative to the single-rollout setting.' },
    bestRollout: { name: 'Best rollout', unit: 'count', note: 'Rollout budget with highest success, as reported in Table 5.' },
    gateAccuracy: { name: 'Development accuracy', unit: '%', better: 'higher', note: 'Accuracy on the 36 development cases for the refined judge.' },
    gateBalanced: { name: 'Development balanced accuracy', unit: '%', better: 'higher', note: 'Balanced accuracy on the 36 development cases for the refined judge.' },
    gateScore: { name: 'Development gate score', unit: '%', better: 'higher', note: 'Gate score for the final JudgeSkill version, Table 4.' },
    balancedAcc: { name: 'Bal. Acc', note: 'Balanced trajectory verification accuracy (%)', unit: '%', better: 'higher' },
    accuracy: { name: 'Accuracy', note: 'Raw trajectory verification accuracy (%)', unit: '%', better: 'higher' },
    precision: { name: 'Precision', note: 'Verification precision (%)', unit: '%', better: 'higher' },
    recall: { name: 'Recall', note: 'Verification recall (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+2\b/i.test(tbl.caption) && tbl.rows.some((r) => /Bal\.\s*Acc/i.test(r.join(' '))));
    if (!t) throw new Error('skilltv-bench: Table 2 not found');

    const domains = tables.find((tbl) => /^Table 3\b/i.test(tbl.caption) && /Domain-level comparison/i.test(tbl.caption));
    if (!domains || domains.rows[0]?.slice(0, 4).join('|') !== 'Domain|Cases|No JudgeSkill|Refined') {
      throw new Error('SkillTV domain headings changed');
    }
    const domainAccuracy: Record<string, number>[] = [{}, {}];
    leaderboard.parts = {};
    for (const [name, , noJudge, refined] of domains.rows.slice(1)) {
      if (name === 'Overall') continue;
      const key = 'accuracy' + name.replace(/[^A-Za-z]/g, '');
      if (key in leaderboard.parts || ![noJudge, refined].every((s) => /^\d+(\.\d+)?%$/.test(s))) {
        throw new Error('Invalid SkillTV domain: ' + name);
      }
      leaderboard.parts[key] = { name, group: 'Domain accuracy', unit: '%', better: 'higher', note: 'Verification accuracy for this domain.' };
      domainAccuracy[0][key] = Number(noJudge.slice(0, -1));
      domainAccuracy[1][key] = Number(refined.slice(0, -1));
    }
    const versions = tables.find((tbl) => /^Table 4\b/i.test(tbl.caption) && /JudgeSkill versions/i.test(tbl.caption));
    const selection = tables.find((tbl) => /^Table 5\b/i.test(tbl.caption) && /rollout-pool selection/i.test(tbl.caption));
    if (!versions || !selection) throw new Error('SkillTV version or selection table missing');
    // Section RQ3 explicitly links refined JudgeSkill to v4. Earlier versions have no Table 2 F1.
    const v4 = 'Agent judge w/ JudgeSkill v4';
    const gate = versions.rows.find((r) => r[0] === v4);
    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r.length < 6) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^method$/i.test(raw)) continue;
      const f1 = firstNum(r[3] ?? '');
      if (f1 === undefined) continue;

      let model = raw;
      let setting: string | undefined;
      if (/^Rubric-based\s+Claude Sonnet 4\.6$/i.test(raw)) {
        model = 'Claude Sonnet 4.6';
        setting = 'rubric';
      } else if (/^Multi-judge$/i.test(raw)) {
        model = 'SkillTV Multi-Judge Ensemble';
      } else if (/^Agent judge w\/o JudgeSkill$/i.test(raw)) {
        model = 'SkillTV Agent Judge (no JudgeSkill)';
      } else if (/^Agent judge w\/ refined JudgeSkill/i.test(raw)) {
        model = 'SkillTV-Evolve Agent Judge';
      }

      const metrics: Record<string, number> = {};
      const prec = firstNum(r[1] ?? '');
      const rec = firstNum(r[2] ?? '');
      const acc = firstNum(r[4] ?? '');
      const bal = firstNum(r[5] ?? '');
      if (bal !== undefined) metrics.balancedAcc = round2(bal * 100);
      if (acc !== undefined) metrics.accuracy = round2(acc * 100);
      if (prec !== undefined) metrics.precision = round2(prec * 100);
      if (rec !== undefined) metrics.recall = round2(rec * 100);

      const refined = model === 'SkillTV-Evolve Agent Judge';
      if (refined) Object.assign(metrics, domainAccuracy[1]);
      if (model === 'SkillTV Agent Judge (no JudgeSkill)') Object.assign(metrics, domainAccuracy[0]);
      const label = refined ? v4 : setting === 'rubric' ? 'Rubric-based judge' : raw;
      const selected = selection.rows.find((row) => row[0] === label);
      if (!selected) throw new Error('Missing SkillTV Table 5 row for ' + label);
      const success = firstNum(selected[1]);
      // The MathML sign can be separated from the magnitude by a space.
      const signed = selected[2].replace(/\s+/g, '').replace(/−/g, '-');
      if (!/^[+-]?\d+(?:\.\d+)?$/.test(signed)) throw new Error('Invalid SkillTV delta ' + selected[2]);
      const delta = Number(signed);
      const best = firstNum(selected[3]);
      if (success !== undefined) metrics.selectionSuccess10 = success;
      metrics.selectionDelta = delta;
      if (best !== undefined) metrics.bestRollout = best;
      if (refined) {
        if (!gate || firstNum(gate[4]) !== metrics.accuracy) throw new Error('SkillTV v4 accuracy mismatch');
        const ga = firstNum(gate[1]);
        const gb = firstNum(gate[2]);
        const gs = firstNum(gate[3]);
        if (ga !== undefined) metrics.gateAccuracy = ga;
        if (gb !== undefined) metrics.gateBalanced = gb;
        if (gs !== undefined) metrics.gateScore = gs;
      }
      const entry: LeaderboardRow = {
        model,
        score: round2(f1 * 100),
        metrics,
      };
      if (setting) entry.setting = setting;
      out.push(entry);
    }
    return out;
  },
};

export default leaderboard;
