// DTU Multi-View Stereo. DINOv3, Table 13(b), section 6.3.4.
// The DTU panel reports distances. Adjacent panels give AUC on unrelated datasets.
// Read the printed Overall column. The component distances are rounded independently.
// The authors use the VGGT pipeline for their DINOv3 ViT-L run.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';

const feed = "https://arxiv.org/html/2508.10104v1";
const id = "dtu-multi-view-stereo";

export function parsePaper(text: string): LeaderboardRow[] {
  for (const field of ["id=\"S6.T13.st2\"", "Multi-view estimation on DTU.", "using ground truth camera information", "DINOv3 ViT-L as the image feature extractor in the VGGT pipeline", "smallest L2-distance between prediction to ground truth"]) {
    if (!text.includes(field)) throw new Error(`${id}: missing ${field}`);
  }
  const table = flatInlinePaperTables(text).filter(t => t[0]?.join('|') === 'Method|Acc.\\downarrow|Comp.\\downarrow|Overall\\downarrow');
  if (table.length !== 1 || table[0].length !== 8) throw new Error('Expected one DTU distance panel');
  const names = ['Gipuma ∗', 'CIDER ∗', 'MASt3R ∗', 'GeoMVSNet ∗', 'DUSt3R', 'VGGT', 'DINOv3'];
  const rows = table[0].slice(1).map(([raw, a, c, overall, ...tail], j) => {
    if (tail.length || raw !== names[j] || ![a,c,overall].every(s => /^\d+\.\d{3}$/.test(s))) throw new Error('Changed DTU scores');
    const [acc, comp, score] = [a,c,overall].map(Number);
    if (Math.abs((acc + comp) / 2 - score) > 0.00051) throw new Error('Inconsistent DTU overall');
    const model = raw.replace(/ ∗$/, '');
    const setting = raw.endsWith('∗') ? 'Ground-truth camera information'
      : model === 'DINOv3' ? 'VGGT with ViT-L, 592×592' : model === 'VGGT' ? 'DINOv2 ViT-L/14, 518×518' : undefined;
    return { model, setting, score, metrics: { acc, comp } };
  });
  return checked(rows, 7);
}

export default {
  benchmark: id,
  static: 'paper',
  url: "https://arxiv.org/html/2508.10104v1#S6.T13.st2",
  feed,
  terms: "Published results from DINOv3, Table 13(b), section 6.3.4 at https://arxiv.org/html/2508.10104v1. See the authors’ paper for terms and attribution.",
  headline: "Overall is the mean of accuracy and completeness distances on DTU. Lower is better. Asterisks in the paper indicate use of ground-truth camera information.",
  host: "Meta",
  stats: {
    acc: { name: "Accuracy distance", unit: "score", better: "lower", note: "Nearest L2 distance from prediction to reference." },
    comp: { name: "Completeness distance", unit: "score", better: "lower", note: "Nearest L2 distance from reference to prediction." },
  },
  async fetch() {
    return parsePaper(await paperHtml(feed));
  },
} satisfies Leaderboard;
