// TRECVID 2023 overview, pp. 19–22. Equations 2–3 measure the fraction of all questions answered at the IoU threshold.
// Table 12 gives the joint video and time match for each team run. Page 21 calls IoU=0.7 primary and compares n=1. Table 11 gives video retrieval alone.
// https://medvidqa.github.io/index-2023.html, VCVAL Evaluation, Temporal segment prediction, requires both a relevant video and matching times.
// https://www-nlpir.nist.gov/projects/tvpubs/tv23.papers/uncwai.pdf, abstract, identifies UNCWAI’s three systems.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://www-nlpir.nist.gov/projects/tvpubs/tv23.papers/tv23overview.pdf";

const board: Leaderboard = {
  benchmark: "medvidqa-vcval-2023",
  url: "https://www-nlpir.nist.gov/projects/tvpubs/tv23.papers/tv23overview.pdf#page=22",
  feed,
  host: "NIST",
  static: 'paper',
  terms: "The authors publish this paper for public reading. Only attributed numerical results are extracted.",
  headline: "Percentage of all 40 questions for which the top prediction retrieves a relevant video and matches the answer interval at a temporal intersection over union of at least 0.7.",
  stats: {
    map: { name: "Video retrieval, MAP", unit: "score", better: "higher" },
    recall5: { name: "Video retrieval, recall at 5", unit: "score", better: "higher" },
    recall10: { name: "Video retrieval, recall at 10", unit: "score", better: "higher" },
    precision5: { name: "Video retrieval, precision at 5", unit: "score", better: "higher" },
    precision10: { name: "Video retrieval, precision at 10", unit: "score", better: "higher" },
    ndcg: { name: "Video retrieval, nDCG", unit: "score", better: "higher" },
    iou03At1: { name: "Top 1, IoU ≥ 0.3", unit: "%", better: "higher" },
    iou05At1: { name: "Top 1, IoU ≥ 0.5", unit: "%", better: "higher" },
    miouAt1: { name: "Top 1, mean IoU", unit: "%", better: "higher" },
    iou03At3: { name: "Top 3, IoU ≥ 0.3", unit: "%", better: "higher" },
    iou05At3: { name: "Top 3, IoU ≥ 0.5", unit: "%", better: "higher" },
    iou07At3: { name: "Top 3, IoU ≥ 0.7", unit: "%", better: "higher" },
    miouAt3: { name: "Top 3, mean IoU", unit: "%", better: "higher" },
    iou03At5: { name: "Top 5, IoU ≥ 0.3", unit: "%", better: "higher" },
    iou05At5: { name: "Top 5, IoU ≥ 0.5", unit: "%", better: "higher" },
    iou07At5: { name: "Top 5, IoU ≥ 0.7", unit: "%", better: "higher" },
    miouAt5: { name: "Top 5, mean IoU", unit: "%", better: "higher" },
    iou03At10: { name: "Top 10, IoU ≥ 0.3", unit: "%", better: "higher" },
    iou05At10: { name: "Top 10, IoU ≥ 0.5", unit: "%", better: "higher" },
    iou07At10: { name: "Top 10, IoU ≥ 0.7", unit: "%", better: "higher" },
    miouAt10: { name: "Top 10, mean IoU", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const paper = await pdfText(feed);
    const retrieval = paper.match(/Team\s+RunID\s+MAP\s+R@5\s+R@10\s+P@5\s+P@10\s+nDCG\s+([\s\S]*?)Table 11: MedVidQA:/)?.[1];
    const table = paper.match(/n\s+Team\s+RunID\s+IoU=0\.3\s+IoU=0\.5\s+IoU=0\.7\s+mIoU\s+([\s\S]*?)Table 12: MedVidQA:/)?.[1];
    if (!retrieval || !table || !paper.includes('Out of these 40 questions') ||
        !paper.includes('12, 657 videos') || !paper.includes('IoU=0.7 the primary metric') ||
        !paper.includes('a score of 50 (n = 1)')) throw Error('Changed VCVAL edition, tables or primary metric');
    const team = (s: string) => s.replace('MI TJU','MI_TJU');
    const systems: Record<string,string> = {
      'UNCWAI run-1': 'Subtitles, T5-large',
      'UNCWAI run-2': 'BigBird, top three by subtitle-answer similarity',
      'UNCWAI run-3': 'Subtitles, T5 with alternative constraints',
      'MI_TJU run-1': 'Multimodal',
    };
    const rows: LeaderboardRow[] = retrieval.trim().split('\n').map(line => {
      const [submitter,run,...values] = team(line).trim().split(/\s+/);
      const model = submitter + ' ' + run;
      if (!/^(?:UNCWAI run-[123]|MI_TJU run-1|VPAI run-1)$/.test(model) || values.length !== 6 ||
          values.some(v => !/^0\.\d+$/.test(v))) throw Error('Changed VCVAL retrieval results');
      const [map,recall5,recall10,precision5,precision10,ndcg] = values.map(Number);
      return { model, submitter, setting: systems[model], score: NaN, metrics: { map,recall5,recall10,precision5,precision10,ndcg } };
    });
    // In the two-column PDF, Figure 18 splits the final mIoU from its line in some Poppler versions.
    const results = table.replace(/(MI[ _]TJU\s+run-1\s+87\.5\s+87\.5\s+75\.0)\s*\n\s*performance of 31\.37[^\n]*\n\s*(77\.71)/, '$1 $2');
    const matches = [...results.matchAll(/^\s*(?:(1|3|5|10)\s+)?(VPAI|MI[ _]TJU|UNCWAI)\s+(run-\d)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?=\s|$)/gm)];
    if (rows.length !== 5 || matches.length !== 20) throw Error('Incomplete VCVAL result table');
    matches.forEach((m,i) => {
      const n = [1,3,5,10][Math.floor(i/5)];
      const row = rows[i%5];
      if (m[1] !== (i%5 === 2 ? String(n) : undefined) || row.model !== team(m[2]) + ' ' + m[3]) {
        throw Error('VCVAL team, run or cutoff changed');
      }
      const values = m.slice(4).map(Number);
      if (!values.every(v => v >= 0 && v <= 100) || values[0] < values[1] || values[1] < values[2]) {
        throw Error('Invalid VCVAL percentages');
      }
      ['iou03','iou05','iou07','miou'].forEach((key,j) => {
        if (key === 'iou07' && n === 1) row.score = values[j];
        else row.metrics![key + 'At' + n] = values[j];
      });
    });
    return checkedRows(rows, 5, 'MedVidQA VCVAL 2023');
  },
};
export default board;
