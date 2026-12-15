import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, round } from '../lib/boards/pb2-grad-ax-tables.ts';

const ARXIV = '2205.12673';

// Paper Section 5.1 specifies GPT-3 is the Davinci (175B) version evaluated on 200 sampled instances per task.
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  BART0: { model: 'BART0', setting: 'Zero-shot' },
  'T0-3B': { model: 'T0-3B', setting: 'Zero-shot' },
  'GPT-3': { model: 'GPT-3 175B (davinci)', setting: 'Zero-shot, 200 samples/task' },
  'DIAL-BART0 (Ours)': { model: 'DIAL-BART0', setting: 'Zero-shot' },
  'DIAL-T0 (Ours)': { model: 'DIAL-T0', setting: 'Zero-shot' },
};

const METRIC_KEYS = [
  'esAcc',
  'asAcc',
  'rcAcc',
  'dcAcc',
  'bwAcc',
  'bwBleu2',
  'bwRougeL',
  'bwGrade',
  'kgF1',
  'kgBleu2',
  'kgRougeL',
  'kgGrade',
] as const;

export default {
  benchmark: 'instructdial',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from InstructDial (arXiv:${ARXIV}, Table 1), licensed under CC BY 4.0.`,
  headline: 'Unweighted mean zero-shot score (0 to 100 scale) across six unseen dialogue tasks (Eval Selection, Answer Selection, Relation Classification, Dialfact Classification, and task-averaged Begins With and Knowledge Grounded generation) from Table 1, with all 12 reported metrics in parts.',
  parts: {
    esAcc: { name: 'Eval Selection Accuracy', group: 'Classification' },
    asAcc: { name: 'Answer Selection Accuracy', group: 'Classification' },
    rcAcc: { name: 'Relation Classification Accuracy', group: 'Classification' },
    dcAcc: { name: 'Dialfact Classification Accuracy', group: 'Classification' },
    bwAcc: { name: 'Begins With Accuracy', group: 'Begins With Generation' },
    bwBleu2: { name: 'Begins With BLEU-2', group: 'Begins With Generation' },
    bwRougeL: { name: 'Begins With ROUGE-L', group: 'Begins With Generation' },
    bwGrade: { name: 'Begins With GRADE', group: 'Begins With Generation' },
    kgF1: { name: 'Knowledge Grounded F1', group: 'Knowledge Grounded Generation' },
    kgBleu2: { name: 'Knowledge Grounded BLEU-2', group: 'Knowledge Grounded Generation' },
    kgRougeL: { name: 'Knowledge Grounded ROUGE-L', group: 'Knowledge Grounded Generation' },
    kgGrade: { name: 'Knowledge Grounded GRADE', group: 'Knowledge Grounded Generation' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t1 = parseLtxTables(html).find(
      (t) => /Table 1:/i.test(t.caption) && /Zero-shot evaluation on unseen tasks/i.test(t.caption),
    );
    if (!t1) throw new Error('instructdial: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let inZeroShot = false;

    for (const r of t1.rows) {
      const label = (r[0] ?? '').trim();
      if (/^Baselines and Our Models$/i.test(label)) {
        inZeroShot = true;
        continue;
      }
      if (/^(?:Few and Full shot|Model Ablations)/i.test(label)) {
        inZeroShot = false;
        continue;
      }
      if (!inZeroShot || !label) continue;

      const vals = METRIC_KEYS.map((_, i) => firstNum(r[1 + i]));
      if (vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];

      const metrics: Record<string, number> = {};
      for (let i = 0; i < METRIC_KEYS.length; i++) {
        metrics[METRIC_KEYS[i]] = round(nums[i], 2);
      }

      const bwAvg = (nums[4] + nums[5] + nums[6] + nums[7]) / 4;
      const kgAvg = (nums[8] + nums[9] + nums[10] + nums[11]) / 4;
      const headlineScore = round((nums[0] + nums[1] + nums[2] + nums[3] + bwAvg + kgAvg) / 6, 2);

      const mapped = MODEL_MAP[label] ?? { model: label, setting: 'Zero-shot' };
      const row: LeaderboardRow = {
        model: mapped.model,
        score: headlineScore,
        metrics,
      };
      if (mapped.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length !== 5) throw new Error(`instructdial: expected 5 zero-shot rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
