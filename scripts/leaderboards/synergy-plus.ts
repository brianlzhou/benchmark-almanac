// Jo, Lee and Lee, medRxiv 10.64898/2026.10.09.26365173v2, Results, first comparison, pp. 2–3, criterion C1. Table 2 and Figure 2a confirm the two leading scores. Methods, Comparators identifies the four free rankers and post hoc MedCPT.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn } from '../lib/boards/doi-source-table.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://www.medrxiv.org/content/10.64898/2026.10.09.26365173v2.full.pdf';

export default {
  benchmark: 'synergy-plus',
  url: 'https://www.medrxiv.org/content/10.64898/2026.10.09.26365173v2',
  feed,
  host: 'Jo, Lee and Lee',
  static: 'paper',
  terms: 'The authors publish version 2 of this preprint on medRxiv under CC BY 4.0.',
  headline: 'The score is mean ROC AUC as a percentage on all 23 official SYNERGY+ test reviews in the open-access package. The target is final inclusion.',
  costPer: 'run',
  stats: {
    reviews: { name: 'Test reviews', unit: 'count' },
    records: { name: 'Test records', unit: 'count' },
    included: { name: 'Included studies', unit: 'count' },
    perThousand: { name: 'Cost per 1,000 records in batches of ten', unit: 'usd', better: 'lower' },
    single: { name: 'Cost per 1,000 single-record requests', unit: 'usd', better: 'lower' },
    wss95: { name: 'Work saved at 95% recall, ranking alone', unit: '%', better: 'higher' },
    minimumRecall: { name: 'Lowest recall at threshold 0.07', unit: '%', better: 'higher' },
    read: { name: 'Records read at threshold 0.07', unit: '%', better: 'lower' },
    reliable: { name: 'Reviews reaching 95% recall at threshold 0.07', unit: 'count', better: 'higher' },
    calibration: { name: 'Observed to expected ratio', unit: 'score' },
    slope: { name: 'Recalibration slope', unit: 'score' },
    observed: { name: 'Observed inclusion rate', unit: '%' },
    predicted: { name: 'Mean predicted inclusion probability', unit: '%' },
    discovery: { name: 'Average time to discovery, ranking alone', unit: 'score', better: 'lower' },
    calibrationLower: { name: 'Observed to expected ratio, 95% lower bound', unit: 'score' },
    calibrationUpper: { name: 'Observed to expected ratio, 95% upper bound', unit: 'score' },
    slopeLower: { name: 'Recalibration slope, 95% lower bound', unit: 'score' },
    slopeUpper: { name: 'Recalibration slope, 95% upper bound', unit: 'score' },
    readLower: { name: 'Records read at threshold 0.07, 95% lower bound', unit: '%' },
    readUpper: { name: 'Records read at threshold 0.07, 95% upper bound', unit: '%' },
    reliabilityLower: { name: 'Reliability at threshold 0.07, 95% Wilson lower bound', unit: '%' },
    reliabilityUpper: { name: 'Reliability at threshold 0.07, 95% Wilson upper bound', unit: '%' },
  },
  async fetch() {
    const paper = (await pdfText(feed)).normalize('NFKC').replace(/\s+/g, ' ');
    const ranks = paper.match(/On the 23 held-out reviews, the mean AUC was (0\.\d+) for Jev and (0\.\d+) for bge-base, the best of four free rankers evaluated; MiniLM reached (0\.\d+), TF-IDF (0\.\d+), and BM25 (0\.\d+)/);
    const postHoc = paper.match(/A biomedical cross-encoder evaluated post hoc reached a mean AUC of (0\.\d+), below bge-base/);
    const cost = paper.match(/Jev cost \$([\d.]+) per 1000 records in ten-record batches and \$([\d.]+) with single-record requests/);
    const total = paper.match(/Scoring all 33,001 held-out records with Jev cost \$([\d.]+),/);
    const work = paper.match(/label-free Jev ranking alone reached (0\.\d+), 0\.128/);
    const minimum = paper.match(/lowest recall was (0\.\d+) in held-out reviews/);
    const read = paper.match(/Threshold τ=0\.07 on the Jev score No No (\d+) of 23; ([\d.]+)%/);
    const calibration = paper.match(/the mean score was (0\.\d+) and the observed inclusion rate (0\.\d+), an observed-to- expected ratio of (0\.\d+).*?recalibration slope of (\d+\.\d+)/);
    const discovery = paper.match(/average time to discovery of (0\.\d+) vs\. 0\.101 in held-out reviews/);
    const bounds = paper.match(/expected ratio of [\d.]+ \(95% CI ([\d.]+)–([\d.]+)\), with a recalibration slope of [\d.]+ \(95% CI ([\d.]+)–([\d.]+)\)/);
    const reliability = paper.match(/C4 Reliability, Jev 23 of 23 \(([\d.]+) to .*? threshold vs\. knee ([\d.]+)%\)/);
    const fraction = paper.match(/C4 Records read, Jev [\d.]+% \(([\d.]+) to .*? threshold vs\. knee ([\d.]+)\)/);
    if (!discovery || !bounds || !reliability || !fraction) throw new Error('SYNERGY+ held-out intervals changed');
    if (!ranks || !postHoc || !cost || !total || !work || !minimum || !read || !calibration ||
        !paper.includes('official split of the package, which assigns 91 development and 23 held-out reviews') ||
        !paper.includes('SYNERGY+ held- 23 33,001 597') || !paper.includes('MedCPT cross-encoder') ||
        !paper.includes('all-MiniLM-L6-v2 and bge-base-en-v1.5')) throw new Error('SYNERGY+ held-out comparison changed');
    const scores = [...ranks.slice(1), postHoc[1]];
    const names = ['Jev (September 2026, build unspecified)', 'bge-base-en-v1.5', 'all-MiniLM-L6-v2', 'TF-IDF', 'BM25', 'MedCPT cross-encoder'];
    const pct = (s: string) => Number((100 * numberIn(s)).toFixed(2));
    return checked(names.map((model, i) => {
      const metrics: Record<string, number> = { reviews: 23, records: 33001, included: 597 };
      const score = pct(scores[i]);
      if (i !== 0) return { model, score, metrics, setting: i === 5 ? 'Post hoc ranking' : 'Zero-shot ranking' };
      Object.assign(metrics, {
        perThousand: numberIn(cost[1]), single: numberIn(cost[2]), wss95: pct(work[1]),
        minimumRecall: pct(minimum[1]), reliable: numberIn(read[1]), read: numberIn(read[2]),
        predicted: pct(calibration[1]), observed: pct(calibration[2]),
        calibration: numberIn(calibration[3]), slope: numberIn(calibration[4]),
        discovery: numberIn(discovery[1]),
        calibrationLower: numberIn(bounds[1]), calibrationUpper: numberIn(bounds[2]),
        slopeLower: numberIn(bounds[3]), slopeUpper: numberIn(bounds[4]),
        reliabilityLower: numberIn(reliability[1]), reliabilityUpper: numberIn(reliability[2]),
        readLower: numberIn(fraction[1]), readUpper: numberIn(fraction[2]),
      });
      return { model, score, metrics, setting: 'Zero-shot, batches of 10', cost: numberIn(total[1]) };
    }), 6);
  },
} satisfies Leaderboard;
