// The visible leaderboard matches the authors' README. Its HTML also contains two commented rows.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { value } from '../lib/boards/extra2-official-tables.ts';

const feed = 'https://vincent-zhq.github.io/hlv-1k-project/';
const board: Leaderboard = {
  benchmark: 'hlv-1k',
  url: feed + '#leaderboard',
  feed,
  terms: 'The authors publish their leaderboard on the HLV-1K project page, which cites CC BY-SA 4.0.',
  headline: 'The leaderboard reports overall accuracy across four temporal reasoning levels for each frame count.',
  parts: {
    frame: 'Frame-level', withinEvent: 'Within-event-level',
    crossEvent: 'Cross-event-level', longTerm: 'Long-term-level',
  },
  stats: { frames: { name: 'Frames', unit: 'count' } },
  async fetch() {
    const source = (await fetchText(feed)).replace(/<!--[\s\S]*?-->/g, '');
    const data = tables(source).filter(t => t[0]?.map(c => c.text).join('|') === '#|Model|LLM Params|Frames|Date|Accuracy Scores (%)');
    if (data.length !== 1 || data[0][1]?.map(c => c.text).join('|') !== 'Frame-level|Within-event-level|Cross-event-level|Long-term-level|Overall') {
      throw new Error('HLV-1K leaderboard changed');
    }
    return checkedRows(data[0].slice(2).map(row => {
      if (row.length !== 10) throw new Error('HLV-1K columns changed');
      const [, name, size, frames, date, frame, within, cross, long, overall] = row.map(c => c.text);
      if (!name || !/^(?:-|\d+(?:\.\d+)?B)$/.test(size) || !/^\d{4}-\d\d-\d\d$/.test(date) || !/^\d+$/.test(frames)) {
        throw new Error('HLV-1K run metadata changed');
      }
      // The linked checkpoint specifies the backbone or tuning that the short display name omits.
      const checkpoint = row[1].html.match(/href="https:\/\/huggingface\.co\/[^/"]+\/([\w.-]+)"/)?.[1];
      const model = checkpoint && checkpoint.toLowerCase() !== name.toLowerCase() ? checkpoint : guardFrontierSnapshot(name);
      return {
        model, date, setting: frames + ' frames', score: value(overall, 100),
        params: size === '-' ? undefined : Number(size.slice(0, -1)), open: size === '-' ? false : undefined,
        metrics: {
          frames: value(frames), frame: value(frame, 100), withinEvent: value(within, 100),
          crossEvent: value(cross, 100), longTerm: value(long, 100),
        },
      };
    }), 9, 'HLV-1K');
  },
};
export default board;
