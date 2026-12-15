// DensePose-COCO. Table 1, p. 8.
// DensePose estimates surface coordinates on people in images. AP is the first result column.
// The caption specifies ResNet-50 for all multi-task runs. The last group adds cascading.
// The authors print AP75 twice. Omit the ambiguous second column rather than infer AR75.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const pdf = "https://openaccess.thecvf.com/content_cvpr_2018/papers/Guler_DensePose_Dense_Human_CVPR_2018_paper.pdf";
const id = "densepose-coco";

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
  const p8 = table(8, ["Method AP AP50 AP75 APM APL AR AR50 AP75 ARM ARL", "Multi-task learning with cascading", "Table 1: Per-instance evaluation of DensePose-RCNN performance on COCO minival."]);
  const rows: LeaderboardRow[] = [];
  let setting = 'Single task';
  for (const line of p8) {
    if (line === 'Multi-task learning') setting = 'ResNet-50, multi-task';
    if (line === 'Multi-task learning with cascading') setting = 'ResNet-50, cascading';
    const m = line.match(/^(DensePose.+?) ((?:\d+\.\d+ ){9}\d+\.\d+)$/);
    if (!m) continue;
    const model = m[1];
    const [score, ap50, ap75, apMedium, apLarge, ar, ar50, , arMedium, arLarge] = m[2].split(' ').map(Number);
    rows.push({ model, setting: model === 'DensePose-ST' ? 'Single task, cascading' : setting,
      score, metrics: { ap50, ap75, apMedium, apLarge, ar, ar50, arMedium, arLarge } });
  }
  if (rows.length !== 7) throw new Error(`${id}: expected 7 model rows`);
  return checked(rows, 7);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=8',
  feed: pdf,
  terms: "Public results from the authors' paper, Table 1, p. 8. See the source for terms and attribution. https://openaccess.thecvf.com/content_cvpr_2018/html/Guler_DensePose_Dense_Human_CVPR_2018_paper.html",
  headline: "Average precision on COCO minival using DensePose surface distances. The table compares training and backbone configurations.",
  parts: {
    apMedium: { name: "AP on medium instances", unit: "%", better: "higher" },
    apLarge: { name: "AP on large instances", unit: "%", better: "higher" },
    arMedium: { name: "AR on medium instances", unit: "%", better: "higher" },
    arLarge: { name: "AR on large instances", unit: "%", better: "higher" },
  },
  stats: {
    ap50: { name: "AP at 0.50", unit: "%", better: "higher" },
    ap75: { name: "AP at 0.75", unit: "%", better: "higher" },
    ar: { name: "Average recall", unit: "%", better: "higher" },
    ar50: { name: "AR at 0.50", unit: "%", better: "higher" },
  },
  async fetch() {
    return parsePaper(await pdfText(pdf));
  },
} satisfies Leaderboard;
