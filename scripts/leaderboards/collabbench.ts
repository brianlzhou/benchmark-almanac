import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.05793';

interface EnvBlock {
  eff?: number;
  tokens?: number;
  help?: number;
  trust?: number;
  empathy?: number;
}

// The repeated Agent 1 / Agent 2 pairs have a different meaning from a harness name.
const taskLabels = {
  cwah: ['', '0_read_book', '5_read_book', '10_put_dishwasher', '16_put_dishwasher', '20_prepare_food',
    '26_prepare_food', '30_put_fridge', '32_put_fridge', '40_setup_table', '49_setup_table'],
  cook: ['', 'asymmetric_advantages', 'coordination_ring', 'counter_circuit', 'cramped_room', 'forced_coordination'],
};
const roleStats: NonNullable<Leaderboard['stats']> = {};
const columns = new Map<string, string[]>();
for (const env of ['cwah', 'cook'] as const) {
  for (const task of taskLabels[env]) {
    const steps = env === 'cwah' && !task;
    // The main CWAH table labels Steps, while Table 6 calls the subtask column Score.
    const measures = [
      [steps ? 'Steps' : 'Score', steps ? 'steps' : 'score', steps ? 'count' : 'score'],
      [steps ? 'StepsStd' : 'ScoreStd', steps ? 'step standard deviation' : 'score standard deviation', steps ? 'count' : 'score'],
      ['Tokens', 'tokens per step', 'tokens'],
      ['Helpfulness', 'helpfulness', 'score'],
      ['Trustfulness', 'trustfulness', 'score'],
      ['Empathy', 'empathy', 'score'],
    ] as const;
    const names: string[] = [];
    for (const [suffix, description, unit] of measures) {
      for (const role of [1, 2]) {
        const key = env + (task ? '_' + task + '_' : '') + 'Agent' + role + suffix;
        const name = (env === 'cwah' ? 'CWAH' : 'Cook') + (task ? ' ' + task : '') + ' Agent ' + role + ' ' + description;
        roleStats[key] = { name, unit };
        names.push(key);
      }
    }
    columns.set(env + '|' + task, names);
  }
}

export default {
  benchmark: 'collabbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CollabBench (arXiv:${ARXIV}) HTML Tables 1, 6 and 7, licensed under CC BY 4.0.`,
  headline:
    'Unweighted mean CB-Affective score (0 to 5 scale, higher is better) across Helpfulness, Trustfulness, and Empathy over both agent roles and both games (CWAH-MultiPlayer and Cook-MultiPlayer) from Table 1, with per-game affective scores in parts and efficiency metrics in stats.',
  parts: {
    cwahHelpfulness: { name: 'CWAH Helpfulness', group: 'CWAH-MultiPlayer' },
    cwahTrustfulness: { name: 'CWAH Trustfulness', group: 'CWAH-MultiPlayer' },
    cwahEmpathy: { name: 'CWAH Empathy', group: 'CWAH-MultiPlayer' },
    cookHelpfulness: { name: 'Cook Helpfulness', group: 'Cook-MultiPlayer' },
    cookTrustfulness: { name: 'Cook Trustfulness', group: 'Cook-MultiPlayer' },
    cookEmpathy: { name: 'Cook Empathy', group: 'Cook-MultiPlayer' },
  },
  stats: {
    ...roleStats,
    cwahSteps: { name: 'CWAH Mean Steps', unit: 'count', better: 'lower' },
    cookScore: { name: 'Cook Mean Game Score', unit: 'score', better: 'higher' },
    cwahTokens: { name: 'CWAH Tokens per Step', unit: 'tokens', better: 'lower' },
    cookTokens: { name: 'Cook Tokens per Step', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find(
      (x) => /Table 1\b/i.test(x.caption) && /Evaluation Results on CollabBench/i.test(x.caption),
    );
    if (!t1) throw new Error('collabbench: Table 1 not found');

    const byKey = new Map<string, { label: string; cwah?: EnvBlock; cook?: EnvBlock }>();
    let env: 'cwah' | 'cook' | null = null;

    const details = new Map<string, Record<string, number>>();
    const paired = (cells: string[]) => cells.length === 12 && cells.every((v, i) => v === 'Agent ' + (1 + i % 2));
    const readPair = (key: string, game: string, task: string, cells: string[]) => {
      const names = columns.get(game + '|' + task);
      if (!names || cells.length !== names.length) return;
      const values = details.get(key) ?? {};
      for (const [c, v] of cells.entries()) {
        if (!/^\d+(?:\.\d+)?$/.test(v)) continue;
        // Both token columns are in thousands. The two deviations are independent of the affective score.
        values[names[c]] = c === 4 || c === 5 ? Number(v) * 1000 : Number(v);
      }
      details.set(key, values);
    };
    const labelled = t1.rows.some((r) => r[0] === 'Method' && paired(r.slice(2)));
    const avg2 = (a: number | undefined, b: number | undefined) =>
      a !== undefined && b !== undefined ? (a + b) / 2 : undefined;

    for (const r of t1.rows) {
      const c0 = (r[0] ?? '').trim();
      const c1 = (r[1] ?? '').trim();
      if (/^CWAH-MultiPlayer$/i.test(c0)) {
        env = 'cwah';
        continue;
      }
      if (/^Cook-MultiPlayer$/i.test(c0)) {
        env = 'cook';
        continue;
      }
      if (!env || !c0 || !c1) continue;
      if (/^(?:Metric|Method|Oracle|Relative Improvements)$/i.test(c0) || isRefRow(c1)) continue;

      const eff = avg2(firstNum(r[2]), firstNum(r[3]));
      const tokK = avg2(firstNum(r[6]), firstNum(r[7]));
      const help = avg2(firstNum(r[8]), firstNum(r[9]));
      const trust = avg2(firstNum(r[10]), firstNum(r[11]));
      const empathy = avg2(firstNum(r[12]), firstNum(r[13]));
      if (help === undefined || trust === undefined || empathy === undefined) continue;

      // Keep fine-tuned "Trained" model separate from base catalog model (no parentheticals).
      const label = /^Trained$/i.test(c0) ? `${c1} + CollabBench RL` : guardSnapshot(c1);
      const key = `${c0}::${c1}`;
      if (labelled) readPair(key, env, '', r.slice(2));
      const rec = byKey.get(key) ?? { label };
      const blk: EnvBlock = {
        eff,
        tokens: tokK !== undefined ? round(tokK * 1000, 0) : undefined,
        help,
        trust,
        empathy,
      };
      if (env === 'cwah') rec.cwah = blk;
      else rec.cook = blk;
      byKey.set(key, rec);
    }

    for (const [game, label] of [['cwah', 'CWAH-MultiPlayer'], ['cook', 'Cook-MultiPlayer']]) {
      const sub = tables.find((t) => /^Table [67]\b.*detailed evaluation results across sub tasks/.test(t.caption)
        && t.rows[0]?.[0] === label && t.rows[3]?.[0] === 'Task' && paired(t.rows[3].slice(3)));
      for (const r of sub?.rows.slice(4) ?? []) {
        const key = r[1] + '::' + r[2];
        if (byKey.has(key) && r[0]) readPair(key, game, r[0], r.slice(3));
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [key, rec] of byKey) {
      const cw = rec.cwah;
      const ck = rec.cook;
      if (!cw || !ck) continue;
      if (
        cw.help === undefined ||
        cw.trust === undefined ||
        cw.empathy === undefined ||
        ck.help === undefined ||
        ck.trust === undefined ||
        ck.empathy === undefined
      ) {
        continue;
      }

      const score = round((cw.help + cw.trust + cw.empathy + ck.help + ck.trust + ck.empathy) / 6, 2);
      const metrics: Record<string, number> = {
        ...details.get(key),
        cwahHelpfulness: round(cw.help, 2),
        cwahTrustfulness: round(cw.trust, 2),
        cwahEmpathy: round(cw.empathy, 2),
        cookHelpfulness: round(ck.help, 2),
        cookTrustfulness: round(ck.trust, 2),
        cookEmpathy: round(ck.empathy, 2),
      };
      if (cw.eff !== undefined) metrics.cwahSteps = round(cw.eff, 2);
      if (ck.eff !== undefined) metrics.cookScore = round(ck.eff, 2);
      if (cw.tokens !== undefined) metrics.cwahTokens = cw.tokens;
      if (ck.tokens !== undefined) metrics.cookTokens = ck.tokens;

      rows.push({ model: rec.label, score, metrics });
    }

    if (rows.length < 5) throw new Error(`collabbench: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
