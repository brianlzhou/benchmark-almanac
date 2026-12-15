import type { Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const dataset = 'agentskillspro/skill-use-leaderboard';
const feed = 'https://datasets-server.huggingface.co/first-rows?dataset=' + dataset + '&config=models_controlled&split=train';
type Result = {
  rank: number; model: string; provider: string; phase: string; n_skills: number; shared_skills: number;
  skill_use_index: number; activation_rate: number; mean_eval_score: number; mean_lift: number;
};
type Scores = { dataset: string; config: string; split: string; truncated: boolean;
  rows: { row_idx: number; truncated_cells: string[]; row: Result }[] };
function check(test: unknown): asserts test {
  if (!test) throw Error('AgentSkillsPro controlled leaderboard, phase or scoring changed');
}
export default {
  benchmark: 'agentskillspro-skill-use',
  url: 'https://huggingface.co/datasets/agentskillspro/skill-use-leaderboard/viewer/models_controlled/train',
  feed,
  terms: 'Dipankar Sarkar and AgentSkillsPro publish the controlled ranking under CC BY 4.0.',
  headline: 'The controlled index weights output quality 60% and skill activation 40%. The 16 models used the same 7,050 skills in the late batch.',
  stats: {
    quality: { name: 'Mean task score out of 100', unit: 'score', better: 'higher' },
    activation: { name: 'Skill activation rate', unit: 'score', better: 'higher' },
    lift: { name: 'Mean lift over the baseline without skills', unit: 'score', better: 'higher' },
    sharedSkills: { name: 'Shared skills', unit: 'count' },
  },
  async fetch() {
    const d = await fetchJson<Scores>(feed);
    check(d.dataset === dataset && d.config === 'models_controlled' && d.split === 'train' && d.truncated === false);
    check(d.rows.length === 16 && new Set(d.rows.map(r => r.row.model)).size === 16);
    return d.rows.map(({ row_idx, truncated_cells, row: r }, i) => {
      check(row_idx === i && truncated_cells.length === 0 && r.rank === i + 1 && r.model && r.provider === 'ollama');
      check(r.phase === 'late' && r.shared_skills === 7050 && r.n_skills === 7050);
      check([r.activation_rate, r.mean_lift, r.skill_use_index].every(x => Number.isFinite(x) && x >= 0 && x <= 1));
      check(Number.isFinite(r.mean_eval_score) && r.mean_eval_score >= 0 && r.mean_eval_score <= 100);
      // The source rounds quality and activation separately. Use the index it publishes.
      check(Math.abs(r.skill_use_index - 0.006*r.mean_eval_score - 0.4*r.activation_rate) < 0.00074);
      return { model: r.model, score: r.skill_use_index, setting: 'Ollama Cloud, late batch, GLM-5.2 judge',
        metrics: { quality: r.mean_eval_score, activation: r.activation_rate, lift: r.mean_lift, sharedSkills: r.shared_skills } };
    });
  },
} satisfies Leaderboard;
