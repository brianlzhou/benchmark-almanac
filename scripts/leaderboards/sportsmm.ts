import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const site = 'https://shijiezhang-research.github.io/SportsMM-website/';
const header = ['Model', 'VQA Acc.', 'REC Acc.@0.5', 'REC mIoU', 'RES mIoU', 'RES P@0.5', 'Counting Acc.', 'Global Cap.', 'Region Cap.', 'Avg'];
const parts = {
  vqa: 'Visual question answering',
  recAccuracy: 'Referring expressions · accuracy at 0.5',
  recOverlap: 'Referring expressions · mean IoU',
  resOverlap: 'Segmentation · mean IoU',
  resPrecision: 'Segmentation · precision at 0.5',
  counting: 'Counting',
  globalCaption: 'Global captions',
  regionCaption: 'Region captions',
};

function percent(raw: string) {
  if (!/^\d+\.\d{2}$/.test(raw) || Number(raw) > 100) throw Error('Invalid SportsMM percentage');
  return Number(raw);
}

export default {
  benchmark: 'sportsmm',
  url: site + '#results',
  feed: site,
  static: 'paper',
  terms: 'The authors publish these aggregate tables with their SportsMM paper.',
  headline: 'The sample-weighted average covers six tasks. The alternative prompts and CASRA runs report only the overall score.',
  harnesses: 'system',
  parts,
  async fetch() {
    const html = await fetchText(site);
    if (!html.includes('SportsMM') || !html.includes('sample-weighted')) throw Error('SportsMM definition changed');
    const data = tables(html).map(t => t.map(r => r.map(x => x.text)));
    const table = (headers: string[]) => {
      const found = data.filter(t => JSON.stringify(t[0]) === JSON.stringify(headers));
      if (found.length !== 1) throw Error('Expected one SportsMM results table');
      return found[0].slice(1);
    };
    const direct = new Map<string, LeaderboardRow>();
    let open: boolean | undefined;
    for (const row of table(header)) {
      const model = row[0];
      if (row.length === 1 && model === 'Closed-source Models' && open === undefined) { open = false; continue; }
      if (row.length === 1 && model === 'Open-source Models' && open === false) { open = true; continue; }
      if (!model || row.length !== header.length || open === undefined || direct.has(model)) throw Error('Invalid SportsMM direct result');
      const metrics = Object.fromEntries(Object.keys(parts).map((key, i) => [key, percent(row[i + 1])]));
      direct.set(model, {model, setting: 'Direct answer', score: percent(row[9]), open, metrics});
    }
    const rows: LeaderboardRow[] = [...direct.values()];
    const seen = new Set<string>();
    for (const r of table(['Backbone', 'Baseline', 'Baseline+CoT', 'CASRA'])) {
      const [model, baseline, prompted, agent] = r;
      if (r.length !== 4 || direct.get(model)?.score !== percent(baseline) || seen.has(model)) throw Error('SportsMM backbone mismatch');
      seen.add(model);
      rows.push({model, setting: 'Single-generation CoT', open: direct.get(model)?.open, score: percent(prompted)});
      rows.push({model, harness: 'CASRA', open: direct.get(model)?.open, score: percent(agent)});
    }
    if (direct.size !== 11 || seen.size !== 4) throw Error('SportsMM paper table changed');
    return rows;
  },
} satisfies Leaderboard;
