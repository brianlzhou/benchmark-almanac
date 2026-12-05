import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { numeric } from './west-flagships.ts';
export interface BigBenchScoreFile {
  model: { model_family: string; model_name: string; decoding_params?: { temperature?: number } };
  task: { task_name: string };
  scores: { subtask_description: string; number_of_shots: number; score_dict: Record<string, number> }[];
}
export function liteRows(files: BigBenchScoreFile[], tasks: string[]): LeaderboardRow[] {
  if (files.length !== tasks.length || new Set(files.map(f => f.task.task_name)).size !== tasks.length || files.some(f => !tasks.includes(f.task.task_name)))
    throw new Error('BIG-bench Lite needs every task exactly once');
  const model = files[0].model;
  if (files.some(f => f.model.model_family !== model.model_family || f.model.model_name !== model.model_name)) throw new Error('BIG-bench Lite model mismatch');
  const rows: LeaderboardRow[] = [];
  const shots = new Set(files[0].scores.filter(s => s.subtask_description === files[0].task.task_name).map(s => s.number_of_shots));
  for (const shot of shots) {
    const parts: Record<string, number> = {};
    for (const file of files) {
      const scores = file.scores.filter(s => s.subtask_description === file.task.task_name && s.number_of_shots === shot);
      if (scores.length > 1) throw new Error('Duplicate BIG-bench task aggregate');
      if (scores.length === 1) parts[file.task.task_name] = numeric(scores[0].score_dict.normalized_aggregate_score);
    }
    // Never treat a partial task set as the benchmark's score.
    if (Object.keys(parts).length !== tasks.length) continue;
    const temperature = model.decoding_params?.temperature;
    rows.push({ model: `${model.model_family.replace(/ T=\d+$/, '')} ${model.model_name}`, setting: `${shot}-shot${temperature === undefined ? '' : `, temperature ${temperature}`}`,
      score: Object.values(parts).reduce((a, b) => a + b, 0) / tasks.length, metrics: parts });
  }
  if (!rows.length) throw new Error('No complete BIG-bench Lite shot configuration');
  return rows;
}
