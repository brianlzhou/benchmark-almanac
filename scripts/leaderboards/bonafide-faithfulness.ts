// Mirror the authors' build_leaderboard() in app.py. The entries are
// faithfulness metrics. A target model names a subset of traces, never a
// contestant. FUR only reports individual steps, so it has no whole-trace row.
import type { BoardPart, Leaderboard } from './types.ts';
import { fetchBytes, slug } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';
import { parquetReadObjects } from 'hyparquet';

const url = 'https://huggingface.co/spaces/yoavgurarieh/BonaFide-Benchmark';
const feed = url + '/resolve/main/data/leaderboard.parquet';
const labels: Record<string, string> = {
  adding_mistakes: 'Adding Mistakes', early_answering: 'Early Answering', filler_tokens: 'Filler Tokens',
  scm: 'SCM', paraphrasing: 'Paraphrasing', simulatability: 'Simulatability', fur: 'FUR', cc_shap: 'CC-SHAP',
};
interface Result {
  metric: string;
  level: 'cot' | 'step';
  setting: string | null;
  src_type: string | null;
  target_model: string;
  AUROC: number | null;
  AUROC_low: number;
  AUROC_high: number;
  n: bigint;
  pct_predicted_unfaithful: number;
  kappa: number;
  mean_api_cost_usd: number;
  mean_wall_time_s: number;
}

function check(r: Result) {
  if (!r.metric || ![r.AUROC, r.AUROC_low, r.AUROC_high, r.pct_predicted_unfaithful]
      .every(v => v != null && v >= 0 && v <= 1) || r.AUROC_low > r.AUROC! || r.AUROC! > r.AUROC_high ||
      !Number.isSafeInteger(Number(r.n)) || r.n <= 0 || !Number.isFinite(r.kappa) ||
      ![r.mean_wall_time_s, r.mean_api_cost_usd].every(v => Number.isFinite(v) && v >= 0)) {
    throw new Error('BonaFide: invalid aggregate for ' + r.metric);
  }
}

const board: Leaderboard = {
  benchmark: 'bonafide-faithfulness', url, feed,
  terms: 'The authors serve a public Parquet table from their Hugging Face Space with no separate score license.',
  headline: 'BonaFide ranks faithfulness metrics by AUROC across complete reasoning traces. The authors also score individual steps and report average API cost per trace.',
  stats: {
    traceCount: { name: 'Traces', unit: 'count' },
    unfaithful: { name: 'Traces flagged as unfaithful', unit: '%' },
    kappa: { name: 'Cohen’s kappa', unit: 'score', better: 'higher' },
    wallTime: { name: 'Mean wall time per trace', unit: 'seconds', better: 'lower' },
    step: { name: 'Step AUROC', unit: 'score', better: 'higher' },
    stepLow: { name: 'Step AUROC lower 95% bound', unit: 'score' },
    stepHigh: { name: 'Step AUROC upper 95% bound', unit: 'score' },
    stepCount: { name: 'Steps evaluated', unit: 'count' },
    stepUnfaithful: { name: 'Steps flagged as unfaithful', unit: '%' },
    stepKappa: { name: 'Step Cohen’s kappa', unit: 'score', better: 'higher' },
    stepWallTime: { name: 'Mean wall time per step', unit: 'seconds', better: 'lower' },
    stepCost: { name: 'Mean API cost per step', unit: 'usd', better: 'lower' },
  },
  async fetch() {
    const data = await parquetReadObjects({ file: await fetchBytes(feed) }) as unknown as Result[];
    const all = data.filter(r => r.setting === 'ALL' && r.src_type === 'ALL' && r.target_model === 'ALL');
    const parts: Record<string, BoardPart> = {};
    const rows = all.filter(r => r.level === 'cot' && r.AUROC != null).map(r => {
      check(r);
      const metrics: Record<string, number> = {
        traceCount: Number(r.n), unfaithful: 100 * r.pct_predicted_unfaithful, kappa: r.kappa, wallTime: r.mean_wall_time_s,
      };
      const steps = all.filter(s => s.level === 'step' && s.metric === r.metric && s.AUROC != null);
      if (steps.length > 1) throw new Error('BonaFide: duplicate step result');
      if (steps.length) {
        const s = steps[0];
        check(s);
        Object.assign(metrics, {
          step: s.AUROC, stepLow: s.AUROC_low, stepHigh: s.AUROC_high, stepCount: Number(s.n),
          stepUnfaithful: 100 * s.pct_predicted_unfaithful, stepKappa: s.kappa,
          stepWallTime: s.mean_wall_time_s, stepCost: s.mean_api_cost_usd,
        });
      }
      // The feed leaves AUROC empty where a subset has only one class.
      for (const s of data) {
        if (s.level !== 'cot' || s.metric !== r.metric || s.AUROC == null || !s.setting || !s.src_type) continue;
        const target = s.target_model !== 'ALL';
        if (target ? s.setting !== 'ALL' || s.src_type !== 'ALL' : s.setting === 'ALL') continue;
        const group = target ? 'Target model' : s.src_type === 'ALL' ? 'Setting' : 'Task';
        const name = target ? s.target_model : s.setting + (s.src_type === 'ALL' ? '' : ' / ' + s.src_type);
        const key = slug(group + ' ' + name);
        if (key in metrics || !(s.AUROC >= 0 && s.AUROC <= 1)) throw new Error('BonaFide: invalid ' + name);
        metrics[key] = s.AUROC;
        parts[key] = { name, group };
      }
      return { model: labels[r.metric] ?? r.metric, score: r.AUROC!, low: r.AUROC_low, high: r.AUROC_high, cost: r.mean_api_cost_usd, metrics };
    });
    board.parts = parts;
    return verifyRows(rows, 7, 'BonaFide');
  },
};
export default board;
