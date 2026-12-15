// ObjectNet. Perception Encoder, Tables 5, 7 and 29.
// Table 5 gives the standard ObjectNet runs. Use only the ObjectNet columns, excluding the multi-dataset averages.
// The additional table is captioned Table 7 in the HTML and has anchor S2.T8. Check shared settings and scores.
// Table 29 also gives two earlier stages of PEcore L. The final stage repeats the Table 5 model.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';

const feed = "https://arxiv.org/html/2504.13181";
const id = "objectnet";

export function parsePaper(text: string): LeaderboardRow[] {
  for (const field of ["id=\"S2.T5\"", "id=\"S2.T8\"", "id=\"A3.T29\"", "Zero-Shot Image Results.", "IN Overlap (113)", "All Classes (313)", ">+video finetuning</span>"]) {
    if (!text.includes(field)) throw new Error(`${id}: missing ${field}`);
  }
  const tables = flatInlinePaperTables(text);
  const pick = (label: string) => {
    const matches = tables.filter(t => t[1]?.some(x => x.includes(label)) && t[1]?.some(x => x.includes('ObjectNet')));
    if (matches.length !== 1) throw new Error('Missing ObjectNet table for ' + label);
    return matches[0];
  };
  const main = pick('Avg Fine.');
  const extended = pick('IN Overlap (113)');
  const stages = pick('Stage');
  const checkHeader = (t: string[][], fields: string[]) => {
    if (fields.some((field, i) => field && !t[1][i]?.includes(field))) throw new Error('ObjectNet columns changed');
  };
  const meta = ['Model','Encoder Params','Resolution','Data'];
  checkHeader(main, [...meta, '', '', '', 'ObjectNet IN Classes']);
  checkHeader(extended, [...meta, 'ObjectNet', 'All Classes (313)']);
  checkHeader(stages, ['Model', 'Stage', '', '', '', 'ObjectNet IN Classes']);
  if (!extended[1][5].includes('ObjectNet') || !extended[1][4].includes('IN Overlap (113)')) throw new Error('Changed ObjectNet class counts');
  function pct(value: string) {
    if (!/^\d+\.\d$/.test(value) || Number(value) > 100) throw new Error('Invalid ObjectNet accuracy');
    return Number(value);
  }
  function name(raw: string) {
    return raw.replace(/(?: †)? \w+ et al\. \(\d+[a-z]?\)$/, '').replace('PE{}_{core}', 'PEcore ');
  }
  const extra = new Map(extended.slice(2).map(r => [name(r[0]), r]));
  if (extra.size !== 7 || extended.length !== 9 || main.length !== 22 || stages.length !== 6) throw new Error('Changed ObjectNet evaluations');
  const rows: LeaderboardRow[] = [];
  for (const r of main.slice(2)) {
    if (['Proprietary', 'B Scale', 'L Scale', 'Unbounded Scale'].includes(r[0])) continue;
    const raw = name(r[0]);
    const model = raw.replace(/ \(image only\)$/, '');
    if (!/^\d+(\.\d+)?B$/.test(r[1]) || !/^\d+$/.test(r[2]) || !/^\d+(\.\d+)?B$/.test(r[3])) throw new Error('Invalid ObjectNet model metadata');
    const score = pct(r[7]);
    const params = Number(r[1].slice(0,-1));
    const metrics: Record<string, number> = { resolution: Number(r[2]), data: Number(r[3].slice(0,-1)) };
    const x = extra.get(raw);
    if (x) {
      if (x.slice(1,4).join('|') !== r.slice(1,4).join('|') || pct(x[4]) !== score) throw new Error('ObjectNet overlap mismatch');
      metrics.allClasses = pct(x[5]);
      extra.delete(raw);
    }
    const setting = raw !== model ? 'Zero-shot, image only' : model === 'PEcore L' ? 'Zero-shot, video finetuning' : 'Zero-shot';
    rows.push({ model, setting, params, score, metrics });
  }
  if (extra.size || rows.length !== 16) throw new Error('Unmatched ObjectNet models');
  for (const r of stages.slice(2)) {
    const model = name(r[0]);
    const score = pct(r[5]);
    const stage = name(r[1]).replace(/^\+/, '');
    if ((model === 'SigLIP2-L/16' && stage === '-') || (model === 'PEcore L' && stage === 'video finetuning')) {
      if (!rows.some(row => row.model === model && row.score === score)) throw new Error('ObjectNet final run changed');
    } else {
      if (model !== 'PEcore L' || !['image pretraining','image distillation from PEcore G'].includes(stage)) throw new Error('Unexpected ObjectNet stage');
      // Table 29 gives no stage-specific resolution.
      rows.push({ model, setting: 'Zero-shot, ' + stage, score });
    }
  }
  return checked(rows, 18);
}

export default {
  benchmark: id,
  static: 'paper',
  url: "https://arxiv.org/html/2504.13181#S2.T5",
  feed,
  terms: "Published results from Perception Encoder, Tables 5, 7 and 29 at https://arxiv.org/html/2504.13181. See the authors’ paper for terms and attribution.",
  headline: "Zero-shot accuracy on the 113 ObjectNet classes that overlap with ImageNet. Table 7 also reports accuracy on all 313 classes for seven models.",
  host: "Meta",
  aliases: {"SigLIP2-B/16": "siglip2-b-16", "SigLIP2-L/16": "siglip2-l-16"},
  stats: {
    allClasses: { name: "All 313 ObjectNet classes", unit: "%", better: "higher", note: "Zero-shot accuracy including classes outside ImageNet." },
    resolution: { name: "Image resolution in pixels", unit: "count" },
    data: { name: "Training data size", unit: "billions" },
  },
  async fetch() {
    return parsePaper(await paperHtml(feed));
  },
} satisfies Leaderboard;
