// MedSG-Bench evaluates multimodal models on medical image sequence grounding across eight tasks.
// Tables 3 and 5 report average Intersection over Union (IoU, first row per model, %) and Acc@0.5
// (second row per model, %) across all eight tasks and the overall average. The headline is average IoU (%).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://proceedings.neurips.cc/paper_files/paper/2025/file/6c22b0280d0d7d9e0c3126b1e92df1a0-Paper-Datasets_and_Benchmarks_Track.pdf';

const taskKeys = ['rdg', 'nrdg', 'mv', 'ot', 'vcg', 'vpg', 'cmg', 'rg'] as const;

function parseMedSgBlock(section: string): LeaderboardRow[] {
  const lines = section.split('\n');
  const rows: LeaderboardRow[] = [];
  const numsRe = /^\s*(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/;
  for (let i = 1; i + 1 < lines.length; i++) {
    const mid = lines[i].match(/^\s*([A-Za-z][^\n]*?)\s+(\d+B|–|-)\s*$/);
    if (!mid) continue;
    const prevNums = lines[i - 1].match(numsRe);
    const nextNums = lines[i + 1].match(numsRe);
    if (!prevNums || !nextNums) continue;
    const base = mid[1].replace(/\s*\[\d+\]\s*/g, '').replace(/\s*\(Ours\)\s*/i, '').trim();
    const size = mid[2];
    const model = size.endsWith('B') && !base.includes(size) ? `${base}-${size}` : base;
    const iouVals = prevNums.slice(1).map(Number);
    const accVals = nextNums.slice(1).map(Number);
    const metrics: Record<string, number> = { acc05: accVals[8] };
    taskKeys.forEach((k, idx) => { metrics[k] = iouVals[idx]; });
    rows.push({ model, score: iouVals[8], metrics });
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'medsg-bench',
  static: 'paper',
  url: 'https://github.com/Yuejingkun/MedSG-Bench',
  feed,
  terms: 'NeurIPS publishes the paper at https://proceedings.neurips.cc/ and the authors publish code at https://github.com/Yuejingkun/MedSG-Bench.',
  aliases: {
    'MiniCPM-V-2_6-8B': 'minicpm-v-2-6',
    'MiniCPM-O-2_6-8B': 'minicpm-o-2-6',
  },
  headline: 'The headline is average IoU (%) across the eight medical grounding tasks in Tables 3 and 5, with average Acc@0.5 (%) kept alongside.',
  parts: {
    rdg: { name: 'Registered Difference Grounding (RDG)', group: 'IDG', unit: '%' },
    nrdg: { name: 'Non-registered Difference Grounding (NRDG)', group: 'IDG', unit: '%' },
    mv: { name: 'Multi-view Grounding (MV)', group: 'ICG', unit: '%' },
    ot: { name: 'Object Tracking (OT)', group: 'ICG', unit: '%' },
    vcg: { name: 'Visual Concept Grounding (VCG)', group: 'ICG', unit: '%' },
    vpg: { name: 'Visual Patch Grounding (VPG)', group: 'ICG', unit: '%' },
    cmg: { name: 'Cross-modal Grounding (CMG)', group: 'ICG', unit: '%' },
    rg: { name: 'Referring Grounding (RG)', group: 'ICG', unit: '%' },
  },
  stats: {
    acc05: { name: 'Acc@0.5', unit: '%', better: 'higher', note: 'Average share of predictions reaching 0.5 IoU.' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const t3 = pdf.split('Table 3: Performance of different MLLMs on MedSG-Bench')[1]?.split('5     Experiments')[0];
    const t5 = pdf.split('Table 5: Performance of other MLLMs on MedSG-Bench')[1]?.split('Table 6: Bias Analysis')[0];
    if (!t3?.includes('RDG') || !t5?.includes('RDG')) {
      throw new Error('Missing MedSG-Bench Tables 3 or 5');
    }
    const rows = [...parseMedSgBlock(t3), ...parseMedSgBlock(t5)];
    return checked(rows, 28);
  },
};

export default board;
