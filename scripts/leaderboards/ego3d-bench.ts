// Ego3D-Bench: Avg. RMSE is the lower-is-better distance error selected by the catalog.
// Accuracy is a secondary metric. Ego3D-VLM is the adaptation harness, not another benchmark split.
// These are the paper's static results and will not refresh with new model releases.
import type { Leaderboard, LeaderboardRow } from './types.ts';
const FEED = "https://arxiv.org/html/2509.06266";
import { paperRows, paperModel } from '../lib/boards/arxiv-nested-tables.ts';
const board: Leaderboard = {
  harnesses: 'system',
  benchmark: "ego3d-bench", static: 'paper',
  stats: { accuracy: { name: 'Accuracy', unit: '%', better: 'higher' } },
  parts: {
    egoDistanceRMSE: { name: 'Ego distance', group: 'Task type' },
    objectDistanceRMSE: { name: 'Object distance', group: 'Task type' },
  },
  url: "https://raw.githubusercontent.com/vbdi/Ego3D-Bench/main/README.md",
  feed: FEED,
  terms: "The authors publish this source publicly. Robots rules permit this path. Source attribution and licensing apply.",
  async fetch(): Promise<LeaderboardRow[]> {
    const rows = await paperRows(FEED, {table:5, header:'RMSE', score:12, width:13, min:26, skip:'^Chance', metrics:{accuracy:9, egoDistanceRMSE:10, objectDistanceRMSE:11}});
    // Table 1 abbreviates Qwen2.5-VL to Qwen2.5. Section 5.1 names the vision-language family.
    const pairs = new Set<string>();
    const results = rows.map(r => {
      const augmented = r.model.startsWith('Ego3D-VLM ');
      const label = augmented ? paperModel(r.model.slice(10)) : r.model;
      const size = /^Qwen2\.5-(3|7|32|72)B$/.exec(label)?.[1];
      if (/^Qwen/i.test(label) && !size) throw new Error('Review Ego3D Qwen label: ' + label);
      const model = size ? 'Qwen2.5-VL-' + size + 'B' : label;
      const key = JSON.stringify([model, augmented]);
      if (pairs.has(key)) throw new Error('Duplicate Ego3D result: ' + model);
      pairs.add(key);
      return augmented ? { ...r, model, harness: 'Ego3D-VLM' } : { ...r, model };
    });
    const models = new Set(results.map(r => r.model));
    if (models.size !== 13 || results.length !== 26 ||
        ![3, 7, 32, 72].every(size => models.has('Qwen2.5-VL-' + size + 'B'))) {
      throw new Error('Review Ego3D model pairs');
    }
    return results;
  },
};
export default board;
