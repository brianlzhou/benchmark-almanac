// DINOv2 MODEL_CARD.md, Evaluation, iNaturalist 2018, classif. (acc), linear. Read all eight register and backbone variants.
// Lines 9–21 describe the two model families. Lines 97–101 give the parameter counts. The ViT-B/14 row with registers starts directly with a td.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://raw.githubusercontent.com/facebookresearch/dinov2/HEAD/MODEL_CARD.md";

const board: Leaderboard = {
  benchmark: "inaturalist-2018",
  url: "https://github.com/facebookresearch/dinov2/blob/main/MODEL_CARD.md#evaluation",
  feed,
  host: "Meta AI",
  static: 'paper',
  terms: "Meta publishes DINOv2 evaluation results in its public model card. The importer reads only the iNaturalist column.",
  headline: "Linear classification accuracy on iNaturalist 2018 for the eight DINOv2 backbones with and without register tokens.",
  async fetch(): Promise<LeaderboardRow[]> {
    const card = await fetchText(feed);
    const table = card.match(/## Evaluation[\s\S]*?(<table>[\s\S]*?<\/table>)/)?.[1];
    if (!table || !card.includes('Apache License 2.0') || !card.includes('4 register tokens')) {
      throw Error('Missing DINOv2 evaluation or model details');
    }
    // The published HTML omits an opening tr for ViT-B and repeats one for ViT-g.
    const normalized = table.replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<\/tr>\s*(?=<td>)/g, '</tr><tr>').replace(/<tr>\s*<tr>/g, '<tr>');
    const [tasks, metrics, methods, ...runs] = tables(normalized)[0];
    if (tasks[5]?.text !== 'iNaturalist 2018' || tasks[0]?.attrs.colspan !== '2' || tasks[1]?.attrs.colspan !== '3' ||
        metrics[8]?.text !== 'classif. (acc)' || methods[6]?.text !== 'linear' || runs.length !== 8) {
      throw Error('Unrecognized iNaturalist columns');
    }
    const sizes = new Map([['ViT-S/14', 0.021], ['ViT-B/14', 0.086], ['ViT-L/14', 0.3], ['ViT-g/14', 1.1]]);
    const rows = runs.map(cells => {
      const backbone = cells[0].text, registers = cells[1].text, value = cells[8].text;
      if (cells.length !== 10 || !sizes.has(backbone) || ![':x:', ':white_check_mark:'].includes(registers) ||
          !/^\d{1,2}\.\d%$/.test(value)) throw Error('Changed DINOv2 backbone or score');
      const variant = registers === ':x:' ? '' : ' with registers';
      return { model: 'DINOv2 ' + backbone + variant, score: Number(value.slice(0,-1)),
        setting: 'Linear classifier', params: sizes.get(backbone), license: 'Apache-2.0' };
    });
    return checkedRows(rows, 8, 'iNaturalist 2018');
  },
};
export default board;
