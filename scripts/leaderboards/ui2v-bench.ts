import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.24427';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  // Exact versions specified in Section 5.1
  if (/^SeedDance$/i.test(s)) return 'Seedance-1.0-pro';
  if (/^Wan2\.1$/i.test(s)) return 'Wan2.1-I2V-14B-480P';
  if (/^CogvideoX$/i.test(s)) return 'CogVideoX1.5-5B';
  if (/^Hailuo$/i.test(s)) return 'MiniMax-Hailuo-02 (tier unspecified)';
  return s;
}

export default {
  benchmark: 'ui2v-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from UI2V-Bench (arXiv:${ARXIV}, Tables 1, 2 and 4), distributed under the arXiv.org perpetual non-exclusive license.`,
  parts: {
    chainHs: { name: 'Human Society', group: 'Question chain score', unit: 'score', better: 'higher' },
    chainNe: { name: 'Natural Environment', group: 'Question chain score', unit: 'score', better: 'higher' },
    chainPi: { name: 'Physical Interactions', group: 'Question chain score', unit: 'score', better: 'higher' },
    chainTc: { name: 'Temporal Changes', group: 'Question chain score', unit: 'score', better: 'higher' },
    reasoning: { name: 'Reasoning Average', group: 'Dimension Averages', unit: 'score', better: 'higher' },
    spatial: { name: 'Spatial Understanding Average', group: 'Dimension Averages', unit: 'score', better: 'higher' },
    category: { name: 'Category Understanding', group: 'Dimension Averages', unit: 'score', better: 'higher' },
    attribute: { name: 'Attribute Binding Average', group: 'Dimension Averages', unit: 'score', better: 'higher' },
    hs: { name: 'Human Society', group: 'Reasoning', unit: 'score', better: 'higher' },
    ne: { name: 'Natural Environment', group: 'Reasoning', unit: 'score', better: 'higher' },
    pi: { name: 'Physical Interactions', group: 'Reasoning', unit: 'score', better: 'higher' },
    tc: { name: 'Temporal Changes', group: 'Reasoning', unit: 'score', better: 'higher' },
    leftRight: { name: 'Left-Right', group: 'Spatial Understanding', unit: 'score', better: 'higher' },
    upDown: { name: 'Up-Down', group: 'Spatial Understanding', unit: 'score', better: 'higher' },
    dressing: { name: 'Dressing', group: 'Attribute Binding', unit: 'score', better: 'higher' },
    personAttr: { name: 'Person Attribute', group: 'Attribute Binding', unit: 'score', better: 'higher' },
    objHolding: { name: 'Object Holding', group: 'Attribute Binding', unit: 'score', better: 'higher' },
    emotion: { name: 'Emotion', group: 'Attribute Binding', unit: 'score', better: 'higher' },
    personAction: { name: 'Person Action', group: 'Attribute Binding', unit: 'score', better: 'higher' },
    color: { name: 'Color', group: 'Attribute Binding', unit: 'score', better: 'higher' },
    size: { name: 'Size', group: 'Attribute Binding', unit: 'score', better: 'higher' },
    shape: { name: 'Shape', group: 'Attribute Binding', unit: 'score', better: 'higher' },
    textures: { name: 'Textures', group: 'Attribute Binding', unit: 'score', better: 'higher' },
    pattern: { name: 'Pattern', group: 'Attribute Binding', unit: 'score', better: 'higher' },
    condition: { name: 'Condition', group: 'Attribute Binding', unit: 'score', better: 'higher' },
  },
  stats: {
    chainAvg: { name: 'Question chain score', unit: 'score', better: 'higher', note: 'The average reported in Table 4.' },
    imageQuality: { name: 'Image Quality', unit: 'score', better: 'higher' },
    aestheticQuality: { name: 'Aesthetic Quality', unit: 'score', better: 'higher' },
    motionSmoothness: { name: 'Motion Smoothness', unit: 'score', better: 'higher' },
    videoTextAlign: { name: 'Video-Text Alignment', unit: 'score', better: 'higher' },
    videoImageSim: { name: 'Video-Image Similarity', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall Image Understanding score (0 to 100 scale, equal mean of Reasoning, Spatial Understanding, Category Understanding, and Attribute Binding) from Table 2 of UI2V-Bench (arXiv:2509.24427), with Table 1 dimension and sub-dimension scores in parts and Table 2 video quality and alignment metrics in stats. Higher is better. Exact model variants follow Section 5.1.',
  aliases: {
    'Seedance-1.0-pro': 'seedance-v1-pro',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1a = tables.find(
      (tbl) => /Table 1:/i.test(tbl.caption) && tbl.rows.some((r) => r.includes('Left-right')),
    );
    const t1b = tables.find(
      (tbl) => /Table 1:/i.test(tbl.caption) && tbl.rows.some((r) => r.includes('Dressing')),
    );
    const t2 = tables.find(
      (tbl) => /Table 2:/i.test(tbl.caption) && tbl.rows.some((r) => /Motion Smoothness/i.test(r.join(' '))),
    );
    if (!t1a || !t1b || !t2) throw new Error('ui2v-bench: Tables 1 or 2 not found');

    const partA = new Map<string, number[]>();
    for (const r of t1a.rows.slice(2)) {
      if (r.length < 10) continue;
      const m = cleanLtxCell(r[0]);
      const vals = r.slice(1, 10).map(firstNum);
      if (m && vals.every((x) => x !== undefined)) partA.set(m, vals as number[]);
    }

    const partB = new Map<string, number[]>();
    for (const r of t1b.rows.slice(3)) {
      if (r.length < 13) continue;
      const m = cleanLtxCell(r[0]);
      const vals = r.slice(1, 13).map(firstNum);
      if (m && vals.every((x) => x !== undefined)) partB.set(m, vals as number[]);
    }

    const t4 = tables.find((t) => /Table 4:/i.test(t.caption) && /Question Chain Score/i.test(t.caption));
    if (!t4 || t4.rows[1]?.slice(1).join('|') !== 'Human Society|Natural Environment|Physical Interactions|Temporal Changes|Avg.') {
      throw new Error('ui2v-bench: Table 4 headers changed');
    }
    // Section 5.1 explicitly distinguishes three open and two closed models.
    const openByName = new Map<string, boolean>([
      ['Wan2.1', true], ['CogvideoX', true], ['HunyuanVideo', true], ['SeedDance', false], ['Hailuo', false],
    ]);
    const chains = new Map<string, number[]>();
    for (const [name, ...values] of t4.rows.slice(2)) {
      if (chains.has(name) || values.length !== 5 || values.some((v) => !/^\d+(?:\.\d+)?$/.test(v))) {
        throw new Error('ui2v-bench: Invalid question chain row ' + name);
      }
      chains.set(name, values.map(Number));
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      if (r.length < 7) continue;
      const rawModel = cleanLtxCell(r[0]);
      const vals = r.slice(1, 7).map(firstNum);
      if (!rawModel || vals.some((x) => x === undefined)) continue;
      const v2 = vals as number[];
      const a = partA.get(rawModel);
      const b = partB.get(rawModel);
      if (!a || !b) continue;
      const chain = chains.get(rawModel);
      if (!chain || !openByName.has(rawModel)) throw new Error('ui2v-bench: Unknown model ' + rawModel);
      rows.push({
        open: openByName.get(rawModel),
        model: mapModel(rawModel),
        score: v2[5],
        metrics: {
          chainHs: chain[0],
          chainNe: chain[1],
          chainPi: chain[2],
          chainTc: chain[3],
          chainAvg: chain[4],
          hs: a[0],
          ne: a[1],
          pi: a[2],
          tc: a[3],
          reasoning: a[4],
          leftRight: a[5],
          upDown: a[6],
          spatial: a[7],
          category: a[8],
          dressing: b[0],
          personAttr: b[1],
          objHolding: b[2],
          emotion: b[3],
          personAction: b[4],
          color: b[5],
          size: b[6],
          shape: b[7],
          textures: b[8],
          pattern: b[9],
          condition: b[10],
          attribute: b[11],
          imageQuality: v2[0],
          aestheticQuality: v2[1],
          motionSmoothness: v2[2],
          videoTextAlign: v2[3],
          videoImageSim: v2[4],
        },
      });
    }
    if (rows.length !== 5) throw new Error(`ui2v-bench: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
