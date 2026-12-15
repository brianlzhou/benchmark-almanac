// Google Universal Image Embedding Challenge. Table 5, p. 8.
// The challenge tests image retrieval. The private split contains the 70% of queries reserved for final scoring.
// Use the CLIP backbones and training methods the table names. Keep both backbones for the ensemble.
// Table 6 reports separate experiments on UnED. It does not give the challenge scores.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const pdf = "https://openaccess.thecvf.com/content/ICCV2023/papers/Ypsilantis_Towards_Universal_Image_Embeddings_A_Large-Scale_Dataset_and_Challenge_for_ICCV_2023_paper.pdf";
const id = "google-universal-image-embedding-challenge";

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
  const p8 = table(8, ["Model Team Techniques mMP@5 (private split)", "Table 5: Summary of techniques used in the top 6 winning solutions", "scores on the private split in the challenge."]);
  const rows: LeaderboardRow[] = [];
  for (const line of p8) {
    const m = line.match(/^Top ([1-6]) (.+?) \[\d+\] (CLIP ViT-H\/14(?: \+ CLIP ViT-L\/14)?) → (Multi-domain data .+) (\d+\.\d+)$/);
    if (m) {
      const [, rank, team, model, setting, score] = m;
      if (Number(rank) !== rows.length + 1) throw new Error('Unexpected challenge ranking');
      const models = model.includes(' + ') ? model.split(' + ') : undefined;
      rows.push({ model, setting, models, score: Number(score), submitter: team === '- - -' ? undefined : team });
    }
    const ref = line.match(/^(CLIP ViT-H\/14) - (Reference model \(1024-D\)) (\d+\.\d+)$/);
    if (ref) rows.push({ model: ref[1], setting: ref[2], score: Number(ref[3]) });
  }
  if (rows.length !== 7) throw new Error(`${id}: expected 7 model rows`);
  return checked(rows, 7);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=8',
  feed: pdf,
  terms: "Public results from the authors' paper, Table 5, p. 8. See the source for terms and attribution. https://openaccess.thecvf.com/content/ICCV2023/html/Ypsilantis_Towards_Universal_Image_Embeddings_A_Large-Scale_Dataset_and_Challenge_for_ICCV_2023_paper.html",
  headline: "Mean modified precision at 5 on the private challenge split. The paper reports six fine-tuned entries and a 1024-dimensional reference model.",
  async fetch() {
    return parsePaper(await pdfText(pdf));
  },
} satisfies Leaderboard;
