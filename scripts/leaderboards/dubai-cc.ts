// GeoVLM-R1, Change Detection and Image Captioning, CD Dubai-CC column group. The first metric is Rouge1. Retain Rouge-L and Meteor.
// The GeoVLM-R1-Toolkit README repeats every cell at lines 313–525. InternVL2-8B has dashes for every Dubai-CC metric.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { guardFrontierSnapshot, checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://mustansarfiaz.github.io/GeoVLM-R1/";

const board: Leaderboard = {
  benchmark: "dubai-cc",
  url: feed,
  feed,
  host: "GeoVLM-R1",
  static: 'paper',
  terms: "The project publishes this comparison as a static HTML table. Only its Dubai-CC figures and system names are read.",
  headline: "ROUGE-1 for Dubai-CC change captions in the GeoVLM-R1 comparison. The team also reports ROUGE-L and METEOR.",
  stats: {
    rougeL: { name: "ROUGE-L", unit: "score", better: "higher" },
    meteor: { name: "METEOR", unit: "score", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const candidates = tables(await fetchText(feed)).filter(t => t[0]?.[1]?.text === 'CD Dubai-CC');
    if (candidates.length !== 1) throw Error('Missing unique Dubai-CC table');
    const [tasks, metrics, ...runs] = candidates[0];
    if (tasks[0]?.text !== 'Model' || tasks[0].attrs.rowspan !== '2' || tasks[1].attrs.colspan !== '3' ||
        tasks[2]?.text !== 'CD LEVIR-MCI' || metrics.slice(0, 3).map(c => c.text).join('|') !== 'Rouge1|Rouge-L|Meteor' ||
        metrics.length !== 21 || runs.length !== 7) throw Error('Changed GeoVLM-R1 evaluation table');
    const rows: LeaderboardRow[] = [];
    for (const cells of runs) {
      const [model, ...values] = cells.slice(0, 4).map(c => c.text);
      if (!model || cells.length !== 22) throw Error('Incomplete GeoVLM-R1 row');
      if (model === 'InternVL2-8B' && values.every(v => v === '-')) continue;
      if (!values.every(v => /^\d+(?:\.\d+)?$/.test(v) && Number(v) <= 100)) throw Error('Invalid Dubai-CC metric');
      const [score, rougeL, meteor] = values.map(Number);
      rows.push({ model: guardFrontierSnapshot(model), score, metrics: { rougeL, meteor } });
    }
    return checkedRows(rows, 6, 'Dubai-CC');
  },
};
export default board;
