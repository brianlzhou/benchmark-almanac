// Meta FAIR, perception_models README, Audio Event Localization Benchmarks, Internal Bench (AUROC) column. Use the linked checkpoint name for each row.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://raw.githubusercontent.com/facebookresearch/perception_models/HEAD/README.md";

const board: Leaderboard = {
  benchmark: "audio-event-localization-meta",
  url: "https://github.com/facebookresearch/perception_models#audio-event-localization-benchmarks",
  feed,
  static: 'paper',
  terms: "Meta FAIR posts this evaluation table and checkpoint links publicly. The private recordings are not accessed.",
  headline: "Area under the receiver operating characteristic curve on Meta’s internal audio event localization test.",
  async fetch(): Promise<LeaderboardRow[]> {
    const source = await fetchText(feed);
    const section = source.split('#### Audio Event Localization Benchmarks')[1]?.split(/\n#+ /)[0];
    if (!section) throw Error('Missing Audio Event Localization Benchmarks');
    const table = section.split('\n').filter(l => l.startsWith('|')).map(l => l.split('|').slice(1,-1).map(s => s.trim()));
    const [header,,...data] = table;
    const target = header.indexOf('Internal Bench (AUROC)');
    if (target < 3 || header[1] !== 'Model' || header[2] !== 'Checkpoint' || data.length !== 3) {
      throw Error('Changed Meta internal benchmark table');
    }
    const rows = data.map(cells => {
      const match = cells[2]?.match(/^\[\x60(pe-a-frame-(?:small|base|large))\x60\]\((https:\/\/huggingface\.co\/facebook\/[^)]+)\)$/);
      if (!match || !match[2].endsWith('/' + match[1]) || cells.length !== header.length ||
          !/^\d+\.\d+$/.test(cells[target])) throw Error('Unexpected Meta internal benchmark row');
      const [,model,link] = match;
      return { model, link, score: Number(cells[target]) };
    });
    return checkedRows(rows, 3, 'Meta Internal Bench (AUROC)');
  },
};
export default board;
