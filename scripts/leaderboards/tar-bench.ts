// AI City 2026 Track 3, in-domain TAR. Tracks 7 and 8 are separate tests.
// The July 1 notice excludes temporal localization from the official mean:
// https://www.aicitychallenge.org/2026-track3/
import type { BoardPart, Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardW4Snapshot, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const path = 'https://eval.aicitychallenge.org/aicity2026/submission/leaderboard';
const feed = path + '/stats/general/3';
const tasks: Record<string, string> = {
  bcq_accuracy: 'Binary choice', mcq_accuracy: 'Multiple choice',
  bcq_openended_bertscore_f1: 'Binary choice explanation', mcq_openended_bertscore_f1: 'Multiple choice explanation',
  open_qa_bertscore_f1: 'Open questions', causal_linkage_bertscore_f1: 'Causal linkage',
  scene_description_bertscore_f1: 'Scene description', temporal_description_bertscore_f1: 'Temporal description',
  video_summarization_bertscore_f1: 'Video summarization',
};
const parts: Record<string, BoardPart> = {};
for (const [key, name] of Object.entries(tasks)) {
  const accuracy = key.endsWith('_accuracy');
  parts[key] = { name, group: accuracy ? 'Accuracy' : 'BERTScore F1', unit: accuracy ? '%' : 'score', better: 'higher' };
}
type Entry = {
  teamId: number | null;
  teamName: string;
  isBaseline: boolean;
  data: { models_used: string };
  mean: number;
  score: Record<string, number>;
};
const board: Leaderboard = {
  benchmark: 'tar-bench', url: path + '?trackId=3&type=general', feed, parts,
  terms: 'The AI City Challenge publishes the in-domain leaderboard as public JSON without a separate score license.',
  headline: 'Mean of nine task scores, expressed as a percentage. The organizers removed temporal localization from the mean on July 1, 2026. Team entries represent complete systems.',
  verified: 'official AI City Challenge baseline',
  stats: { localization: { name: 'Temporal localization mIoU', unit: 'score', better: 'higher', note: 'The organizers exclude this task from the ranking.' } },
  async fetch() {
    const entries = await fetchJson<Entry[]>(feed);
    const rows = entries.map(r => {
      const name = r.data.models_used.trim();
      const metrics: Record<string, number> = { localization: r.score.temporal_localization_miou };
      if (!name || !r.teamName || typeof r.isBaseline !== 'boolean' || r.isBaseline !== (r.teamId === null) ||
          !Number.isFinite(metrics.localization) || !(metrics.localization >= 0 && metrics.localization <= 1)) throw new Error('TAR: invalid entry');
      let sum = 0;
      for (const key of Object.keys(tasks)) {
        const v = r.score[key];
        const accuracy = key.endsWith('_accuracy');
        if (!Number.isFinite(v) || v < (accuracy ? 0 : -1) || v > 1) throw new Error('TAR: invalid ' + key);
        sum += v;
        metrics[key] = accuracy ? 100 * v : v;
      }
      if (!Number.isFinite(r.mean) || r.mean !== r.score.mean || Math.abs(sum / 9 - r.mean) > 1e-7) throw new Error('TAR: task set changed');
      const score = 100 * r.mean;
      if (r.isBaseline) {
        const model = guardW4Snapshot(name.replace(/ \(with reasoning\)$/, ''));
        const setting = name.endsWith(' (with reasoning)') ? 'With reasoning' : undefined;
        return { model, setting, verified: true, score, metrics };
      }
      // The board lists fine-tuned and multi-model systems by team. It may
      // name only a model family. Team names are not unique but IDs are.
      if (!Number.isSafeInteger(r.teamId)) throw new Error('TAR: missing team ID');
      return { model: 'TAR team ' + r.teamId + ' (' + name + ')', submitter: r.teamName, score, metrics };
    });
    return verifyRows(rows, 82, 'TAR');
  },
};
export default board;
