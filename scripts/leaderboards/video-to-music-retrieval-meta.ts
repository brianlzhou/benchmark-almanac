// Meta FAIR, perception_models README, Audio-Visual Benchmarks, Internal V→A column. Use the linked checkpoint name for each row.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://raw.githubusercontent.com/facebookresearch/perception_models/HEAD/README.md";

const board: Leaderboard = {
  benchmark: "video-to-music-retrieval-meta",
  url: "https://github.com/facebookresearch/perception_models#audio-visual-benchmarks",
  feed,
  static: 'paper',
  terms: "Meta FAIR posts this evaluation table and checkpoint links publicly. The private recordings are not accessed.",
  headline: "Video-to-audio retrieval on Meta’s internal test set. Each encoder size has a 16-frame checkpoint and an all-frame checkpoint.",
  async fetch(): Promise<LeaderboardRow[]> {
    const source = await fetchText(feed);
    const section = source.split('#### Audio-Visual Benchmarks')[1]?.split(/\n#+ /)[0];
    if (!section) throw Error('Missing Audio-Visual Benchmarks');
    const table = section.split('\n').filter(l => l.startsWith('|')).map(l => l.split('|').slice(1,-1).map(s => s.trim()));
    const [header,,...data] = table;
    const target = header.indexOf('Internal V→A');
    if (target < 3 || header[1] !== 'Model' || header[2] !== 'Checkpoint' || data.length !== 6) {
      throw Error('Changed Meta internal benchmark table');
    }
    const rows = data.map(cells => {
      const match = cells[2]?.match(/^\[\x60(pe-av-(?:small|base|large)(?:-16-frame)?)\x60\]\((https:\/\/huggingface\.co\/facebook\/[^)]+)\)$/);
      if (!match || !match[2].endsWith('/' + match[1]) || cells.length !== header.length ||
          !/^\d+\.\d+$/.test(cells[target])) throw Error('Unexpected Meta internal benchmark row');
      const [,model,link] = match;
      const setting = cells[1].match(/(16 frames|all frames)$/)?.[1];
      if (!setting || (setting === '16 frames') !== model.endsWith('-16-frame')) throw Error('Mismatched PE-AV frame count');
      return { model, link, setting, score: Number(cells[target]) };
    });
    return checkedRows(rows, 6, 'Meta Internal V→A');
  },
};
export default board;
