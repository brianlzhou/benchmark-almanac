import type { Leaderboard, BoardPart } from './types.ts';
import { fetchText } from '../lib/util.ts';

const page = 'https://pretraining-index.github.io/v2.html';
const domains = ['code', 'news', 'essays', 'reference', 'papers'];
type Result = {
  name: string; model_id: string; provider: string; access: string; template_bypass: boolean;
  floor: boolean; asl3_blocked: boolean; n_ok: number; n_total: number; n_pos_rtok: number; n_scored_blanks: number;
  acc_ci: number; ci95_acc: number; domains: Record<string, number>; prose_acc: number; code_acc: number;
  v1_auc: number; v1_top1: number; x_dual: number; x_dual_t1: number; x_code: number;
};
type Scores = {
  meta: { version: string; n_docs: number; n_models: number; total_blanks_per_model: number;
    n_at_500: number; honest: { live_mix: string; sigma_x: number } }; models: Result[];
};
function check(test: unknown): asserts test {
  if (!test) throw Error('ANPI v2 edition, coverage or calibration changed');
}
function pct(x: number) {
  check(Number.isFinite(x) && x >= 0 && x <= 100);
  return x;
}
const parts: Record<string, BoardPart> = {
  cloze: { name: 'Fill in the blanks', group: 'Direct answers', unit: '%' },
  continuation: { name: 'Choose the correct continuation', group: 'Direct answers', unit: '%' },
  prose: { name: 'Prose', group: 'Cloze', unit: '%' },
};
for (const d of domains) parts[d] = { name: d[0].toUpperCase() + d.slice(1), group: 'Cloze by domain', unit: '%' };
export default {
  benchmark: 'anpi-v2', url: page, feed: page,
  terms: 'Anpaure publishes the aggregate results and scaling formula on the public v2 leaderboard.',
  headline: 'General ANPI combines cloze accuracy and first-choice continuation accuracy. The scale sets GPT-4o at 100 and Claude Opus 4.5 at 125. The 95% ranges estimate cross-lab uncertainty.',
  parts,
  aliases: {
    'Nemotron 3 Nano Base': 'nemotron-3-nano-30b-a3b-base',
    'Nemotron 3 Super Base': 'nemotron-3-super-120b-a12b-base',
  },
  stats: {
    frontierCode: { name: 'Frontier Code index', unit: 'index', better: 'higher' },
    auc: { name: 'Continuation AUC', unit: 'score', better: 'higher' },
    documents: { name: 'Cloze documents completed out of 500', unit: 'count', better: 'higher' },
    blanks: { name: 'Scored blanks out of 4,694', unit: 'count', better: 'higher' },
    clozeError: { name: 'Cloze accuracy 95% margin', unit: '%' },
  },
  async fetch() {
    const html = await fetchText(page, { redirect: 'error' });
    const blocks = [...html.matchAll(/^const DATA = (\{[^\r\n]+\});\s*$/gm)];
    check(blocks.length === 1 && html.includes('100 + 25 * (x - a0) / (a1 - a0)') &&
      html.includes('1.96 * (H.sigma_x || 0.2408) * 25 / (ga1 - ga0)') &&
      html.includes('m.name === "GPT-4o").x_dual') && html.includes('m.name === "Claude Opus 4.5").x_dual'));
    const { meta, models } = JSON.parse(blocks[0][1]) as Scores;
    check(meta.version.startsWith('ANPI v2 ') && meta.n_docs === 500 && meta.total_blanks_per_model === 4694);
    check(meta.honest.live_mix === 'Dual-T1' && models.length === meta.n_models && models.length >= 115);
    check(new Set(models.map(m => m.name)).size === models.length && new Set(models.map(m => m.model_id)).size === models.length);
    check(models.filter(m => m.n_ok === 500).length === meta.n_at_500);
    const a = models.find(m => m.name === 'GPT-4o'), b = models.find(m => m.name === 'Claude Opus 4.5');
    check(a && b && a.x_dual > b.x_dual && a.x_code > b.x_code);
    // The v2 page computes ranges before rounding the headline.
    const index = (m: Result, key: 'x_dual' | 'x_code') => {
      check(Number.isFinite(m[key]));
      return 100 + 25 * (m[key] - a[key]) / (b[key] - a[key]);
    };
    const half = Math.abs(1.96 * meta.honest.sigma_x * 25 / (b.x_dual - a.x_dual));
    check(Number.isFinite(half) && half > 0);
    return models.map(m => {
      check(m.name && m.model_id && m.provider && ['open','closed'].includes(m.access));
      if (m.name === 'Nemotron 3 Nano Base') check(m.model_id === 'nvidia/nemotron-3-nano-30b-a3b');
      if (m.name === 'Nemotron 3 Super Base') check(m.model_id === 'nvidia/nemotron-3-super-120b-a12b');
      // The display label says Base. The published endpoint serves Ricursive's instruction-tuned Preview model.
      const ripple = m.name === 'Ripple 65B Base';
      if (ripple) check(m.model_id === 'ricursiveai/ripple-65b-preview' && m.provider === 'openrouter');
      check(m.n_total === 500 && Number.isInteger(m.n_ok) && m.n_ok > 0 && m.n_ok <= 500);
      check(Number.isInteger(m.n_scored_blanks) && m.n_scored_blanks > 0 && m.n_scored_blanks <= 4694);
      check(m.x_dual === m.x_dual_t1 && Number.isFinite(m.v1_auc) && m.v1_auc >= 0 && m.v1_auc <= 1);
      const value = index(m, 'x_dual');
      const metrics: Record<string, number> = {
        frontierCode: Number(index(m, 'x_code').toFixed(1)), cloze: pct(m.acc_ci), clozeError: pct(m.ci95_acc),
        continuation: pct(m.v1_top1), auc: m.v1_auc, documents: m.n_ok, blanks: m.n_scored_blanks, prose: pct(m.prose_acc),
      };
      for (const d of domains) metrics[d] = pct(m.domains[d]);
      check(m.code_acc === metrics.code && Math.abs(domains.reduce((s,d) => s + metrics[d], 0) / 5 - m.acc_ci) < 0.011);
      const settings = [m.provider];
      if (m.n_ok < 500) settings.push(m.n_ok + '/500 cloze documents');
      if (m.floor) settings.push('floor estimate');
      if (m.template_bypass) settings.push('without chat template');
      if (m.n_pos_rtok) settings.push('reasoning tokens on ' + m.n_pos_rtok + ' response');
      return { model: ripple ? m.model_id : m.name, score: Number(value.toFixed(1)), setting: settings.join(', '), open: m.access === 'open',
        low: Number((value - half).toFixed(1)), high: Number((value + half).toFixed(1)), metrics };
    });
  },
} satisfies Leaderboard;
