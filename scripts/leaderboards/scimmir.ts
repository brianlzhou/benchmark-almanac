// SciMMIR Table 4 reports both retrieval directions on the full test and two subsets.
// The headline is the first full-test MRR. The authors do not average the two directions.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperPdfText } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/pdf/2401.13478';
const fineTuned = ['CLIP-base', 'CLIP-base+BERT', 'BLIP-base', 'BLIP-base+BERT', 'BLIP2-FLAN-T5-XL', 'CLIP-base+OCR'];
const zeroShot = [
  'CLIP-base', 'BLIP-base', 'BLIP2-FLAN-T5-XL', 'BLIP2-FLAN-T5-XXL', 'BLIP2-OPT-2.7B',
  'BLIP2-OPT-6.7B', 'LLaVA-V1.5-7B', 'mPLUG-Owl2-LLaMA2-7B', 'Kosmos-2', 'LLaMA-Adapter2-7B',
];
const columns = [
  'txtToImg', 'txtToImgHits10', 'imgToTxt', 'imgToTxtHits10',
  'Figuretxt→imgMRR', 'Figuretxt→imgHits@10', 'Figureimg→txtMRR', 'Figureimg→txtHits@10',
  'Tabletxt→imgMRR', 'Tabletxt→imgHits@10', 'Tableimg→txtMRR', 'Tableimg→txtHits@10',
];

export function sciMMIRRows(text: string): LeaderboardRow[] {
  const header = 'ALL Figure* Table* Model' + ' txt→img img→txt'.repeat(3) + ' MRR Hits@10'.repeat(6);
  const caption = 'Table 4: The main results of SciMMIR benchmark.';
  const normalized = text.replace(/\s+/g, ' ');
  const sections = normalized.split(caption);
  const blocks = sections[0].split(header);
  if (sections.length !== 2 || blocks.length !== 2) throw new Error('SciMMIR Table 4 header or caption changed');

  // The PDF centers FT and ZS vertically inside their groups. Poppler may put a label
  // on its own line or beside a model. Validate both groups against their full rosters.
  const tokens = blocks[1].trim().split(' ');
  let pos = 0;
  const rows: LeaderboardRow[] = [];
  for (const [marker, setting, models] of [['FT', 'fine-tuned', fineTuned], ['ZS', 'zero-shot', zeroShot]] as const) {
    let marked = false;
    for (const model of models) {
      if (tokens[pos] === marker && !marked) {
        marked = true;
        pos++;
      }
      if (tokens[pos++] !== model) throw new Error('SciMMIR Table 4 model or order changed at ' + model);
      const metrics: Record<string, number> = {};
      for (const key of columns) {
        const cell = tokens[pos++];
        if (!cell || !/^\d{1,3}\.\d{2,3}$/.test(cell) || Number(cell) > 100)
          throw new Error('Invalid SciMMIR Table 4 percentage for ' + model + ' ' + key);
        metrics[key] = Number(cell);
      }
      rows.push({ model, setting, score: metrics.txtToImg, metrics });
    }
    if (!marked) throw new Error('Missing SciMMIR group label ' + marker);
  }
  if (pos !== tokens.length) throw new Error('Unexpected SciMMIR Table 4 values');
  return checked(rows, 16);
}

const board: Leaderboard = {
  benchmark: 'scimmir', static: 'paper', url: 'https://arxiv.org/abs/2401.13478', feed,
  headline: 'Table 4 lists text-to-image MRR first, so this is the full-benchmark text-to-image MRR.',
  terms: 'The authors publish the results in the arXiv paper. https://arxiv.org/abs/2401.13478',
  parts: { txtToImg: { name: 'Text to image MRR', unit: '%' }, imgToTxt: { name: 'Image to text MRR', unit: '%' } },
  stats: {
    txtToImgHits10: { name: 'All text to image Hits@10', unit: '%', better: 'higher' },
    imgToTxtHits10: { name: 'All image to text Hits@10', unit: '%', better: 'higher' },
    'Figuretxt→imgMRR': { name: 'Figure text to image MRR', unit: '%', better: 'higher' },
    'Figuretxt→imgHits@10': { name: 'Figure text to image Hits@10', unit: '%', better: 'higher' },
    'Figureimg→txtMRR': { name: 'Figure image to text MRR', unit: '%', better: 'higher' },
    'Figureimg→txtHits@10': { name: 'Figure image to text Hits@10', unit: '%', better: 'higher' },
    'Tabletxt→imgMRR': { name: 'Table text to image MRR', unit: '%', better: 'higher' },
    'Tabletxt→imgHits@10': { name: 'Table text to image Hits@10', unit: '%', better: 'higher' },
    'Tableimg→txtMRR': { name: 'Table image to text MRR', unit: '%', better: 'higher' },
    'Tableimg→txtHits@10': { name: 'Table image to text Hits@10', unit: '%', better: 'higher' },
  },
  async fetch() {
    return sciMMIRRows(await paperPdfText(feed));
  },
};
export default board;
