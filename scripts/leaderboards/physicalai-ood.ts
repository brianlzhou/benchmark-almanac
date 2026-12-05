import type { Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { gradioTables, numeric } from '../lib/boards/west-flagships.ts';
const feed = 'https://nvidia-physicalai-ood-leaderboard.hf.space/config';
export default {
  benchmark: 'physicalai-ood', url: 'https://huggingface.co/spaces/nvidia/PhysicalAI-OOD-Leaderboard', feed,
  terms: 'NVIDIA publishes these opted-in leaderboard rows through its public Gradio app.',
  headline: 'Track 1 chain-of-causation top1 AlpaJudge score. Track 2 auto-labeling is a separate task and is not combined with it.',
  stats: { avgk: { name: 'Mean of six rollouts', unit: 'score', better: 'higher' }, topk: { name: 'Best of six rollouts', unit: 'score', better: 'higher' }, coverage: { name: 'Coverage', unit: '%', better: 'higher' } },
  async fetch() {
    const tables = gradioTables(await fetchJson(feed));
    const t = tables.find(t => t.headers.includes('avgk_score') && t.headers.includes('topk_score'));
    if (!t) throw new Error('PhysicalAI Track 1 table missing');
    const at = (r: unknown[], h: string) => r[t.headers.indexOf(h)];
    const rows = t.data.filter(r => /^\d+$/.test(String(at(r, 'Rank')))).map(r => {
      const coverage = String(at(r, 'Coverage'));
      if (!/^\d+(\.\d+)?%$/.test(coverage)) throw new Error('Invalid coverage');
      return { model: String(at(r, 'Model')), submitter: String(at(r, 'Organization')), date: String(at(r, 'Submitted')),
        score: numeric(at(r, 'top1_score')), metrics: { avgk: numeric(at(r, 'avgk_score')), topk: numeric(at(r, 'topk_score')), coverage: Number(coverage.slice(0, -1)) } };
    });
    if (!rows.length) throw new Error('PhysicalAI Track 1 leaderboard empty');
    return rows;
  },
} satisfies Leaderboard;
