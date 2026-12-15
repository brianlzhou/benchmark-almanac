import type { Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const dataset = 'agentskillspro/serum-grounded';
const feed = 'https://datasets-server.huggingface.co/first-rows?dataset=' + dataset + '&config=leaderboard&split=train';
type Result = {
  rank: number; model: string; provider: string; overall_aq: number; level: string;
  literal_recall: number; conceptual_alignment: number; scenarios_scored: number; run_status: string;
};
type Scores = { dataset: string; config: string; split: string; truncated: boolean;
  rows: { row_idx: number; truncated_cells: string[]; row: Result }[] };
function check(test: unknown): asserts test {
  if (!test) throw Error('Serum aggregate, coverage or scoring changed');
}
export default {
  benchmark: 'serum-grounded',
  url: 'https://huggingface.co/datasets/agentskillspro/serum-grounded/viewer/leaderboard/train',
  feed,
  terms: 'Dipankar Sarkar and AgentSkillsPro publish the aggregate scores under CC BY 4.0.',
  headline: 'Alignment Quotient weights recall 40% and alignment 60%. Each model gets a score on the scenarios it completed. GLM-5.2 wrote and judged the scenarios and also competed.',
  stats: {
    recall: { name: 'Literal recall', unit: 'score', better: 'higher' },
    alignment: { name: 'Conceptual alignment', unit: 'score', better: 'higher' },
    scenarios: { name: 'Scenarios scored out of 130', unit: 'count', better: 'higher' },
  },
  async fetch() {
    const d = await fetchJson<Scores>(feed);
    check(d.dataset === dataset && d.config === 'leaderboard' && d.split === 'train' && d.truncated === false);
    check(d.rows.length === 33 && new Set(d.rows.map(r => r.row.model)).size === d.rows.length);
    check(d.rows.filter(r => r.row.scenarios_scored === 130).length === 21);
    return d.rows.map(({ row_idx, truncated_cells, row: r }, i) => {
      check(row_idx === i && truncated_cells.length === 0 && r.rank === i + 1 && r.model && r.provider === 'ollama');
      check(Number.isInteger(r.scenarios_scored) && r.scenarios_scored > 0 && r.scenarios_scored <= 130);
      check(r.run_status === 'ok' || (r.run_status === 'unavailable' && r.scenarios_scored < 130));
      check([r.literal_recall, r.conceptual_alignment].every(x => Number.isFinite(x) && x >= 0 && x <= 1));
      // Source fields have different precision. Preserve the published AQ.
      check(Number.isFinite(r.overall_aq) && Math.abs(r.overall_aq - 40*r.literal_recall - 60*r.conceptual_alignment) < 0.011);
      const settings = ['Ollama Cloud', 'GLM-5.2 judge'];
      if (r.scenarios_scored < 130) settings.push(r.scenarios_scored + '/130 scenarios');
      if (r.run_status === 'unavailable') settings.push('model became unavailable');
      return { model: r.model, score: r.overall_aq, setting: settings.join(', '),
        metrics: { recall: r.literal_recall, alignment: r.conceptual_alignment, scenarios: r.scenarios_scored } };
    });
  },
} satisfies Leaderboard;
