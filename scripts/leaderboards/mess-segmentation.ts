// MESS reports the same mean mIoU in two tables, by domain and by dataset.
// The subsequent tables use prompts made from ground truth and are outside zero-shot evaluation.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables } from '../lib/html.ts';
import { fetchText, slug } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://blumenstiel.github.io/mess-benchmark/leaderboard/';
const board: Leaderboard = {
  benchmark: 'mess-segmentation', url, feed: url,
  terms: 'The authors publish the MESS leaderboard on GitHub Pages. No robots.txt restriction applies to this page.',
  headline: 'Mean intersection over union across 22 datasets in the zero-shot evaluation.',
  async fetch() {
    const html = await fetchText(url);
    const section = html.match(/<h2 id="zero-shot-semantic-segmentation">([\s\S]+?)<h2 /)?.[1];
    const results = tables(section ?? '');
    if (results.length !== 2) throw new Error('MESS: missing zero-shot tables');
    const rows = new Map<string, LeaderboardRow>();
    const parts: NonNullable<Leaderboard['parts']> = {};
    for (const [index, [head, ...body]] of results.entries()) {
      const group = index === 0 ? 'Domain' : 'Dataset';
      const labels = head.slice(1, -1).map((c) => c.text);
      if (head[0].text !== 'Model' || head.at(-1)?.text !== 'Mean' || labels.length !== (index === 0 ? 5 : 22)) {
        throw new Error('MESS: unexpected ' + group + ' columns');
      }
      const keys = labels.map((name) => {
        const key = slug(name);
        if (!key || key in parts) throw new Error('MESS: duplicate part ' + name);
        parts[key] = { name, group };
        return key;
      });
      const seen = new Set<string>();
      for (const cells of body) {
        const model = cells[0].text;
        if (!model || /^(Random|Best supervised)\b/.test(model)) continue;
        if (seen.has(model) || cells.length !== head.length ||
            cells.slice(1).some((c) => !c.text || !(+c.text >= 0 && +c.text <= 100))) {
          throw new Error('MESS: invalid row for ' + model);
        }
        seen.add(model);
        const score = Number(cells.at(-1)!.text);
        const row = rows.get(model);
        if (index === 1 && row?.score !== score) throw new Error('MESS: inconsistent mean for ' + model);
        const metrics = { ...row?.metrics };
        keys.forEach((key, i) => { metrics[key] = Number(cells[i + 1].text); });
        rows.set(model, { model, score, metrics });
      }
      if (seen.size !== rows.size) throw new Error('MESS: model lists disagree');
    }
    board.parts = parts;
    return verifyRows([...rows.values()], 13, 'MESS');
  },
};
export default board;
