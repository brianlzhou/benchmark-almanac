// WikiDO. Tables 3, 5 and 6, pp. 6 to 8.
// Page 2 highlights CLIP’s zero-shot out-of-distribution R@1 of 68%, corresponding to Table 3’s 68.2 image-to-text result.
// Z means zero-shot. W marks fine-tuning on 100,000 WikiDO pairs. Additional experiments vary sample count and loss.
// Tables 5 and 6 repeat four reference runs. Verify their full vectors before retaining only the new configurations.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const pdf = "https://proceedings.neurips.cc/paper_files/paper/2024/file/fe759454e97d56d3aea73a1512364d5f-Paper-Datasets_and_Benchmarks_Track.pdf";
const id = "wikido";

export function parsePaper(text: string): LeaderboardRow[] {
  const pages = text.split('\f');
  function table(page: number, headers: string[]) {
    const lines = (pages[page - 1] ?? '').replace(/−/g, '-').split(/\r?\n/).map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
    const flat = lines.join(' ');
    for (const header of headers) {
      if (!flat.includes(header)) throw new Error(`${id}: missing ${header} on page ${page}`);
    }
    return lines;
  }
  const p6 = table(6, ["Table 3: Comparison of state-of-the-art VLMs.", "W IKI DO ID Test set (3K) (N =128) W IKI DO OOD Test set (3K) (N =128)", "Model Image → Text Text → Image Image → Text Text → Image", "R@1 R@5 R@10 R@1 R@5 R@10 R@1 R@5 R@10 R@1 R@5 R@10"]);
  const p7 = table(7, ["Table 5: Effect of scaling the ID data on OOD generalization using BLIP (ViT-L).", "# samples Image → Text Text → Image Image → Text Text → Image"]);
  const p8 = table(8, ["Table 6: Performance of models trained on different finetuning objectives trained on 100K split.", "ViT-L backbone is used for both BLIP and BLIP-2.", "Loss Model Image → Text Text → Image Image → Text Text → Image"]);
  const p2 = table(2, ["CLIP, achieves a modest zero-shot R@1 of 68% on the OOD test set."]);
  const keys = ['idI2t1', 'idI2t5', 'idI2t10', 'idT2i1', 'idT2i5', 'idT2i10', '', 'oodI2t5', 'oodI2t10', 'oodT2i1', 'oodT2i5', 'oodT2i10'];
  const rows: LeaderboardRow[] = [];
  const reference = new Map<string, string>();
  const sizes = new Map<string, number>();
  function scores(line: string) {
    const cells = line.split(' ').slice(-12);
    if (cells.length !== 12 || !cells.every(c => /^\d+\.\d$/.test(c) && Number(c) <= 100)) throw new Error('Invalid WikiDO recalls');
    return cells.map(Number);
  }
  function add(model: string, setting: string, values: number[]) {
    const metrics: Record<string, number> = {};
    keys.forEach((key, j) => { if (key) metrics[key] = values[j]; });
    if (!sizes.has(model)) throw new Error('Unknown WikiDO model');
    rows.push({ model, setting, score: values[6], params: sizes.get(model), metrics });
    if (setting === 'WikiDO 100K') reference.set(model, values.join('|'));
  }
  function check(model: string, values: number[]) {
    if (reference.get(model) !== values.join('|')) throw new Error('Inconsistent WikiDO reference results');
  }
  for (const [j, line] of p6.entries()) {
    const m = line.match(/^((?:BLIP(?:-2)?|CLIP) \(ViT-[BLG]\))-(\d+)M$/);
    if (!m) continue;
    if (!p6[j - 1].startsWith('Z ') || !p6[j + 1].startsWith('W ')) throw new Error('WikiDO Z/W labels changed');
    sizes.set(m[1], Number(m[2]) / 1000);
    add(m[1], 'Zero-shot', scores(p6[j - 1]));
    add(m[1], 'WikiDO 100K', scores(p6[j + 1]));
  }
  const scaling = p7.filter(line => /^(100K|200K|354K) /.test(line));
  if (scaling.length !== 3) throw new Error('Missing WikiDO sample settings');
  for (const line of scaling) {
    const size = line.split(' ')[0];
    if (size === '100K') check('BLIP (ViT-L)', scores(line));
    else add('BLIP (ViT-L)', 'WikiDO ' + size, scores(line));
  }
  const lossRows = p8.filter(line => /^(?:ITC(?:\+ITM(?:\+ITG)?)? )?(CLIP|BLIP(?:-2)?) \d+\.\d /.test(line));
  if (lossRows.length !== 6) throw new Error('WikiDO finetuning objectives changed');
  let objective = '';
  for (const line of lossRows) {
    const [, loss, base] = line.match(/^(?:(ITC(?:\+ITM(?:\+ITG)?)?) )?(CLIP|BLIP(?:-2)?) /)!;
    if (loss) objective = loss;
    const model = base + ' (ViT-L)';
    const full = base === 'CLIP' ? 'ITC' : base === 'BLIP' ? 'ITC+ITM' : 'ITC+ITM+ITG';
    if (objective === full) check(model, scores(line));
    else add(model, 'WikiDO 100K, ' + objective, scores(line));
  }
  if (rows.length !== 15) throw new Error(`${id}: expected 15 model rows`);
  return checked(rows, 15);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=6',
  feed: pdf,
  terms: "Public results from the authors' paper, Tables 3, 5 and 6, pp. 6 to 8. See the source for terms and attribution. https://neurips.cc/virtual/2024/poster/97785",
  headline: "Image-to-text Recall@1 on the 3,000-pair out-of-distribution test set. The paper also reports text-to-image retrieval and the in-distribution test set.",
  parts: {
    idI2t1: { name: "In-distribution image to text R@1", unit: "%", better: "higher", group: "In-distribution" },
    idI2t5: { name: "In-distribution image to text R@5", unit: "%", better: "higher", group: "In-distribution" },
    idI2t10: { name: "In-distribution image to text R@10", unit: "%", better: "higher", group: "In-distribution" },
    idT2i1: { name: "In-distribution text to image R@1", unit: "%", better: "higher", group: "In-distribution" },
    idT2i5: { name: "In-distribution text to image R@5", unit: "%", better: "higher", group: "In-distribution" },
    idT2i10: { name: "In-distribution text to image R@10", unit: "%", better: "higher", group: "In-distribution" },
    oodI2t5: { name: "Out-of-distribution image to text R@5", unit: "%", better: "higher", group: "Out-of-distribution" },
    oodI2t10: { name: "Out-of-distribution image to text R@10", unit: "%", better: "higher", group: "Out-of-distribution" },
    oodT2i1: { name: "Out-of-distribution text to image R@1", unit: "%", better: "higher", group: "Out-of-distribution" },
    oodT2i5: { name: "Out-of-distribution text to image R@5", unit: "%", better: "higher", group: "Out-of-distribution" },
    oodT2i10: { name: "Out-of-distribution text to image R@10", unit: "%", better: "higher", group: "Out-of-distribution" },
  },
  async fetch() {
    return parsePaper(await pdfText(pdf));
  },
} satisfies Leaderboard;
