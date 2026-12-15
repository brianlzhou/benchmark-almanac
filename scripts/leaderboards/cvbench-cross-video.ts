// Use the named Overall Accuracy table on the release card. The README's three tier averages are subtasks.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cardNumber, cardTable } from '../lib/boards/hf-card-tables.ts';
import { guardW4Snapshot, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const feed = 'https://huggingface.co/datasets/Dongyh35/CVBench';
const board: Leaderboard = {
  benchmark: 'cvbench-cross-video',
  url: feed + '#benchmark-performance',
  feed,
  terms: 'The authors publish the four overall accuracy values on their public CVBench dataset card.',
  headline: 'Overall accuracy on CVBench’s 1,000 cross-video questions. The dataset card does not identify the frame budget.',
  async fetch() {
    const html = await fetchText(feed);
    const sections = html.split('id="benchmark-performance"');
    if (sections.length !== 2 || !html.includes('Cross-Video Synergies') ||
        !html.includes('1,000 high-quality question-answer (QA) pairs') || !html.includes('1,315 videos') ||
        !html.includes('15 task types')) throw new Error('CVBench: check release');
    const section = sections[1].split('<h2')[0];
    const rows = cardTable(section, ['Model', 'Overall Accuracy']).map(cells => {
      const [name, pct] = cells;
      if (cells.length !== 2 || !pct.endsWith('%')) throw new Error('CVBench: invalid overall accuracy');
      // The release table identifies no size for Qwen2.5-VL or Video-R1 and no dated API snapshots.
      const model = name === 'Gemini-v2.0-Flash' ? name + ' (snapshot unspecified)'
        : name === 'Video-R1' || name === 'Qwen2.5-VL' ? name + ' (size unspecified)' : guardW4Snapshot(name);
      return { model, setting: 'Dataset card, frame count unspecified', score: cardNumber(pct.slice(0, -1), 100) };
    });
    return verifyRows(rows, 4, board.benchmark);
  },
};
export default board;
