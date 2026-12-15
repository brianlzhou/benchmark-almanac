// NTCIR-17 MedNLP-SC RR-TNM, pp. 147-148, sections 4 and 5.1.
// Page 149, Table 2, Accuracy Joint for six systems on all 81 test reports.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { guardFrontierSnapshot, checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://research.nii.ac.jp/ntcir/workshop/OnlineProceedings17/pdf/ntcir/02-NTCIR17-OV-MEDNLP-NakamuraY.pdf";

const board: Leaderboard = {
  benchmark: "ntcir-17-rr-tnm",
  url: feed,
  feed,
  static: 'paper',
  terms: "NII publishes the NTCIR-17 task overview with public aggregate results. No reports or patient data are used.",
  headline: "Joint accuracy requires correct T, N and M predictions on the same report. Accuracies are percentages. Weighted kappa stays on the published scale.",
  parts: {
    t: { name: "T accuracy", group: "Category" },
    n: { name: "N accuracy", group: "Category" },
    m: { name: "M accuracy", group: "Category" },
  },
  stats: {
    kappaT: { name: "T weighted kappa", unit: "score", better: "higher" },
    kappaN: { name: "N weighted kappa", unit: "score", better: "higher" },
    kappaM: { name: "M weighted kappa", unit: "score", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const section = (await pdfText(feed)).match(/Table 2: Results of the RR-TNM subtask\.([\s\S]*?)6\s+DISCUSSION/)?.[1];
    if (!section || !/T\s+N\s+M\s+Joint\s+T\s+N\s+M/.test(section) || !section.includes('Weighted kappa')) {
      throw Error('Missing joint accuracy or kappa columns');
    }
    const rows: LeaderboardRow[] = [];
    const settings: Record<string, string> = {
      'KRad-1': 'Zero-shot, JSON',
      'kuhp-1': 'Instruction tuning, about 0.35 epoch',
      'kuhp-2': 'Instruction tuning, about 0.69 epoch',
      'kuhp-3': 'Instruction tuning, about 0.69 epoch',
      'NAISTSOCRR-1': 'Joint classifier',
      'NAISTSOCRR-2': 'Separate classifiers for T, N and M',
    };
    for (const match of section.matchAll(/^[ \t]*(\S+-\d)\s+(.+?)\s+(Causal|Bidirectional)\s+((?:0\.\d{4}[ \t]+){6}0\.\d{4})[ \t]*$/gm)) {
      const [, system, name, , cells] = match;
      if (!settings[system]) throw Error('Unrecognized system ' + system);
      const [t,n,m,score,kappaT,kappaN,kappaM] = cells.split(/\s+/).map((s,i) => i < 4 ? Number((100*Number(s)).toFixed(2)) : Number(s));
      const blend = system === 'NAISTSOCRR-2';
      if (blend && (!name.includes('Tohoku-BERT-v3') || !section.includes('UTH-BERT'))) throw Error('Changed NAIST blend');
      rows.push({ model: system === 'KRad-1' ? guardFrontierSnapshot(name) : blend ? system : name + ' (' + system + ')',
        submitter: system.split('-')[0], setting: system + ', ' + settings[system],
        ...(blend ? {models:['JMedRoBERTa','Tohoku-BERT-v3','UTH-BERT']} : {}), score,
        metrics: { t,n,m,kappaT,kappaN,kappaM } });
    }
    if (rows.length !== 6 || !section.includes('Majority baseline')) throw Error('Incomplete RR-TNM table');
    return checkedRows(rows, 6, 'RR-TNM');
  },
};
export default board;
