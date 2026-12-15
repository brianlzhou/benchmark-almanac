import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { parseCsv } from '../lib/util.ts';
import { babyFile, babyRoot, babySubtasks } from '../lib/boards/other10-babylm2023.ts';

const parts: Record<string, BoardPart> = {
  blimp: { name: 'BLiMP with supplement', group: 'Task scores' },
  glue: { name: '(Super)GLUE', group: 'Task scores' },
  msgs: { name: 'MSGS test', group: 'Task scores', note: 'Mean Matthews correlation coefficient across MSGS test subtasks.' },
};
const stats: Record<string, BoardStat> = {
  epochs: { name: 'Training epochs', unit: 'count' },
  batchSize: { name: 'Batch size', unit: 'count' },
  learningRate: { name: 'Learning rate', unit: 'score' },
  parameterCount: { name: 'Exact parameter count', unit: 'count' },
};

function score(value: string): number {
  if (!/^-?\d\.\d{3}$/.test(value) || Math.abs(Number(value)) > 1) throw new Error('Invalid BabyLM score');
  return Number(value);
}

function parameters(value: string): number | undefined {
  if (!value) return;
  const parsed = value.match(/^(\d+(?:\.\d+)?)(M| Million|B)?$/i);
  if (!parsed) throw new Error('Invalid BabyLM parameter count');
  return Number(parsed[1]) / (parsed[2] === 'B' ? 1 : parsed[2] ? 1000 : 1e9);
}

// Findings of BabyLM 2023, Sections 5.3–5.4 and Table 2. The organizer CSV
// publishes three decimal places and marks entries for inclusion separately
// from official submissions. Baselines were trained on the challenge data.
// Only the two skylines are the standard pretrained models.
export default {
  benchmark: 'babylm-challenge',
  url: 'https://github.com/babylm/submissions2023/blob/1c01b60e2c66afccda03482cc4dc77385cf69434/model_summary.csv',
  feed: babyRoot + 'model_summary.csv',
  static: 'paper',
  terms: 'The BabyLM organizers publish the 2023 challenge scores and Dynabench subtask results in their public repository.',
  headline: 'The organizers weight BLiMP with its supplement at 50%, (Super)GLUE at 30% and MSGS at 20%. Scores follow the 2023 release. Compare submissions within each training track. Skyline models trained on larger corpora.',
  verified: 'The organizers marked this entry as official in the 2023 model summary.',
  aliases: { 'roberta-base-skyline': 'roberta-base', llamav2_70B_corrected: 'llama-2-70b' },
  parts,
  stats,
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = (await babyFile('model_summary.csv', '58c132557f5724e32e38ccf207b3c8582aaf28545e86c0eaca71241573a642b6')).toString('utf8');
    // Skip the grouping row. Select only results the organizers marked include=1.
    // Two records claim model_id 1344. Only NBrz matches its Dynabench name
    // and components. NBrz0 also fails the paper's weighting by 0.025.
    const all = parseCsv(csv.slice(csv.indexOf('\n') + 1));
    const included = all.filter(r => r.include === '1' && !(r.model_id === '1344' && r.model_name === 'Williams College - NBrz0'));
    const ids = new Set(included.map(r => r.model_id));
    if (all.length !== 205 || included.length !== 67 || ids.size !== 67) throw new Error('Unexpected BabyLM entries');
    const details = await babySubtasks(ids, parts, stats);
    return included.map(r => {
      const id = r.model_id;
      const run = details.get(id)!;
      const model = r.model_name;
      const settings = [r.track];
      if (r.Baseline === '1') settings.push('baseline');
      else if (r.Skyline === '1') settings.push('skyline');
      else if (r.ontime === '0') settings.push('late submission');
      if (id === '1623') settings.push('in-context GLUE, fine-tuned MSGS');
      // Use the organizers' final track and name. Keep the upload ID even
      // when another submission has the same name, track and printed scores.
      settings.push('Dynabench ' + id + (run.name === model ? '' : ' (' + run.name + ')'));
      const metrics: Record<string, number> = {
        blimp: score(r.blimp), glue: score(r.glue), msgs: score(r.msgs_test), ...run.metrics,
      };
      const epochs = r['# of epochs'], batch = r['batch size'], size = r['# of params'];
      if (/^\d+$/.test(epochs)) metrics.epochs = Number(epochs);
      else if (/^\d+-\d+$/.test(epochs)) settings.push(epochs + ' epochs');
      else if (id === '1343') settings.push('1 epoch on 42× expanded data');
      if (/^\d+$/.test(batch)) metrics.batchSize = Number(batch);
      else if (batch === '128*8') settings.push('batch 128 × 8');
      if (r['learning rate']) metrics.learningRate = Number(r['learning rate']);
      if (/^\d+$/.test(size)) metrics.parameterCount = Number(size);
      return {
        model, score: score(r.aggregate_score), setting: settings.join(', '), date: run.date,
        verified: r.official === '1', params: parameters(size), metrics,
      };
    });
  },
} satisfies Leaderboard;
