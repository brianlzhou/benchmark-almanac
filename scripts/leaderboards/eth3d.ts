// ETH3D. Table 4, p. 7.
// The ETH3D two-view evaluation measures disparity error. Page 6 defines avgerr in pixels.
// Read the upper block for all regions. The lower block reports non-occluded regions only.
// Keep the four bad-pixel thresholds and all other published metrics. Lower is better.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const pdf = "https://openaccess.thecvf.com/content_cvpr_2017/papers/Schops_A_Multi-View_Stereo_CVPR_2017_paper.pdf";
const id = "eth3d";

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
  const p7 = table(7, ["Method bad 0.5 bad 1 bad 2 bad 4 avgerr rms A50 A90 A95 A99", "Table 4. Results of two-view stereo methods on our dataset.", "ordered by the bad 2 criterion."]);
  const rows: LeaderboardRow[] = [];
  const keys = ['bad05', 'bad1', 'bad2', 'bad4', 'avgerr', 'rms', 'a50', 'a90', 'a95', 'a99'];
  const data = p7.flatMap(line => {
    const m = line.match(/(SPS-Stereo|SGM\+D\.|MeshStereo|MC-CNN|ELAS) \[[\d, ]+\] ((?:\d+\.\d+ ){9}\d+\.\d+)$/);
    return m ? [{ model: m[1], values: m[2].split(' ').map(Number) }] : [];
  });
  if (data.length !== 10) throw new Error('ETH3D stereo blocks changed');
  for (let i = 0; i < 5; i++) {
    const { model, values } = data[i];
    const visible = data[i + 5];
    if (visible.model !== model) throw new Error('ETH3D region order changed');
    const metrics: Record<string, number> = {};
    for (const [j, key] of keys.entries()) {
      if (key !== 'avgerr') metrics[key] = values[j];
      metrics['visible' + key[0].toUpperCase() + key.slice(1)] = visible.values[j];
    }
    rows.push({ model, setting: 'Two-view stereo', score: values[4], metrics });
  }
  if (rows.length !== 5) throw new Error(`${id}: expected 5 model rows`);
  return checked(rows, 5);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=7',
  feed: pdf,
  terms: "Public results from the authors' paper, Table 4, p. 7. See the source for terms and attribution. https://openaccess.thecvf.com/content_cvpr_2017/html/Schops_A_Multi-View_Stereo_CVPR_2017_paper.html",
  headline: "Mean absolute disparity error in pixels over all regions and stereo pairs. The paper orders its rows by the percentage of errors above two pixels.",
  parts: {
    visibleBad05: { name: "Bad 0.5 in non-occluded regions", unit: "%", better: "lower", note: "Pixels exceeding the stated disparity threshold.", group: "Non-occluded regions" },
    visibleBad1: { name: "Bad 1 in non-occluded regions", unit: "%", better: "lower", note: "Pixels exceeding the stated disparity threshold.", group: "Non-occluded regions" },
    visibleBad2: { name: "Bad 2 in non-occluded regions", unit: "%", better: "lower", note: "Pixels exceeding the stated disparity threshold.", group: "Non-occluded regions" },
    visibleBad4: { name: "Bad 4 in non-occluded regions", unit: "%", better: "lower", note: "Pixels exceeding the stated disparity threshold.", group: "Non-occluded regions" },
    visibleAvgerr: { name: "Mean absolute error in non-occluded regions", unit: "score", better: "lower", note: "Disparity error in pixels.", group: "Non-occluded regions" },
    visibleRms: { name: "RMS disparity error in non-occluded regions", unit: "score", better: "lower", note: "Disparity error in pixels.", group: "Non-occluded regions" },
    visibleA50: { name: "50th percentile in non-occluded regions", unit: "score", better: "lower", note: "Disparity error in pixels.", group: "Non-occluded regions" },
    visibleA90: { name: "90th percentile in non-occluded regions", unit: "score", better: "lower", note: "Disparity error in pixels.", group: "Non-occluded regions" },
    visibleA95: { name: "95th percentile in non-occluded regions", unit: "score", better: "lower", note: "Disparity error in pixels.", group: "Non-occluded regions" },
    visibleA99: { name: "99th percentile in non-occluded regions", unit: "score", better: "lower", note: "Disparity error in pixels.", group: "Non-occluded regions" },
  },
  stats: {
    bad05: { name: "Bad 0.5", unit: "%", better: "lower", note: "Pixels exceeding the stated disparity threshold." },
    bad1: { name: "Bad 1", unit: "%", better: "lower", note: "Pixels exceeding the stated disparity threshold." },
    bad2: { name: "Bad 2", unit: "%", better: "lower", note: "Pixels exceeding the stated disparity threshold." },
    bad4: { name: "Bad 4", unit: "%", better: "lower", note: "Pixels exceeding the stated disparity threshold." },
    rms: { name: "RMS disparity error", unit: "score", better: "lower", note: "Disparity error in pixels." },
    a50: { name: "50th percentile", unit: "score", better: "lower", note: "Disparity error in pixels." },
    a90: { name: "90th percentile", unit: "score", better: "lower", note: "Disparity error in pixels." },
    a95: { name: "95th percentile", unit: "score", better: "lower", note: "Disparity error in pixels." },
    a99: { name: "99th percentile", unit: "score", better: "lower", note: "Disparity error in pixels." },
  },
  async fetch() {
    return parsePaper(await pdfText(pdf));
  },
} satisfies Leaderboard;
