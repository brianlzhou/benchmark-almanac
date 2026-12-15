import type { Leaderboard, BoardPart } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const feed = 'https://raw.githubusercontent.com/anpaure/pretraining-index/main/runs/anpaure_v1_calibrated.json';
const domains = ['code', 'news', 'essays', 'reference', 'papers'];
type Result = {
  name: string; kind: string; access: string; template_bypass: boolean; strict_zero_cot: boolean;
  n_ok: number | null; n_pos_rtok: number; auc: number | null; auc_ci: [number, number];
  mrr: number; mrr_ci: [number, number]; win_rate: number; top1_pct: number; prose_auc: number;
  prose_mrr: number; dom_auc: Record<string, number>; dom_t1: Record<string, number>;
};
type Scores = { meta: { title: string; n_items: number; k_candidates: number; scoring_rule: string }; models: Result[] };
function check(test: unknown): asserts test {
  if (!test) throw Error('ANPI v1 edition, coverage or ranking metric changed');
}
function valid(value: number, max = 1) {
  check(Number.isFinite(value) && value >= 0 && value <= max);
  return value;
}
const parts: Record<string, BoardPart> = { proseAuc: { name: 'Prose', group: 'Pairwise rank AUC' } };
for (const d of domains) {
  const name = d[0].toUpperCase() + d.slice(1);
  parts[d + 'Auc'] = { name, group: 'Pairwise rank AUC' };
  parts[d + 'Top1'] = { name, group: 'Top-1 accuracy', unit: '%' };
}
export default {
  benchmark: 'anpi-v1',
  url: 'https://anpaure.github.io/pretraining-index/v1.html',
  feed,
  terms: 'Anpaure publishes these aggregate scores in the public v1 results file.',
  headline: 'Pairwise rank AUC measures how often the true continuation outranks a distractor. A random ranking scores 0.5. The source clusters 95% intervals by document URL.',
  parts,
  stats: {
    top1: { name: 'Top-1 accuracy', unit: '%', better: 'higher' },
    mrr: { name: 'Mean reciprocal rank', unit: 'score', better: 'higher' },
    winRate: { name: 'Pairwise win rate', unit: '%', better: 'higher' },
    rankings: { name: 'Valid rankings out of 954', unit: 'count', better: 'higher' },
    proseMrr: { name: 'Mean reciprocal rank on prose', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const { meta, models } = await fetchJson<Scores>(feed);
    check(meta.title === 'Anpaure Pretraining Index (ANPI) v1' && meta.n_items === 954 && meta.k_candidates === 8);
    check(meta.scoring_rule === 'pairwise_auc_thurstone_probit_log_bpb');
    check(new Set(models.map(m => m.name)).size === models.length && models.length >= 130);
    // The publisher also lists calibration-only models without any continuation results.
    const scored = models.filter(m => m.auc !== null);
    check(scored.length >= 119 && models.every(m => (m.auc === null) === (m.n_ok === null)));
    return scored.map(m => {
      check(m.name && m.kind && m.strict_zero_cot === true && m.n_pos_rtok === 0 && ['open','closed'].includes(m.access));
      check(m.auc !== null && m.n_ok !== null && Number.isInteger(m.n_ok) && m.n_ok > 0 && m.n_ok <= 954);
      const score = valid(m.auc);
      const [low, high] = m.auc_ci.map(x => valid(x));
      check(low <= score && score <= high && m.mrr_ci[0] <= m.mrr && m.mrr <= m.mrr_ci[1]);
      const metrics: Record<string, number> = {
        top1: valid(m.top1_pct, 100), mrr: valid(m.mrr), winRate: valid(m.win_rate, 100), rankings: m.n_ok,
        mrrLow: valid(m.mrr_ci[0]), mrrHigh: valid(m.mrr_ci[1]), proseMrr: valid(m.prose_mrr), proseAuc: valid(m.prose_auc),
      };
      for (const d of domains) {
        metrics[d + 'Auc'] = valid(m.dom_auc[d]);
        metrics[d + 'Top1'] = valid(m.dom_t1[d], 100);
      }
      // The v1 runner and table builder select the tuned Preview endpoint. The Base label comes from calibration.
      const ripple = m.name === 'Ripple 65B Base';
      if (ripple) check(m.kind === 'base' && m.access === 'open' && m.n_ok === 954 &&
        !m.template_bypass && score === 0.609 && m.top1_pct === 21.17);
      const kind = ripple ? 'post-trained (source label Ripple 65B Base)' : m.kind === 'base' ? 'base' : 'post-trained';
      const settings = [kind, 'zero reasoning tokens reported'];
      if (m.template_bypass) settings.push('without chat template');
      if (m.n_ok < 954) settings.push(m.n_ok + '/954 rankings');
      return { model: ripple ? 'ricursiveai/ripple-65b-preview' : m.name, score, low, high, open: m.access === 'open', setting: settings.join(', '), metrics };
    });
  },
} satisfies Leaderboard;
