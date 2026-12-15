// The source reports no overall score. The headline is the plain mean of the 12 parts, computed by this importer.
// MMLA evaluates LLMs and MLLMs across 12 multimodal language analysis datasets covering six communication dimensions.
// Tables 6, 7, and 8 report full accuracy (primary metric) and five secondary metrics under zero-shot inference,
// supervised fine-tuning, and instruction tuning. Mean weighted F1 across all 12 datasets is kept as a stat.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://proceedings.neurips.cc/paper_files/paper/2025/file/99e6db87fb42f3c9d2d870984e1319db-Paper-Datasets_and_Benchmarks_Track.pdf';

const datasetMeta: [string, string, string][] = [
  ['MIntRec', 'mintrec', 'MIntRec'],
  ['MIntRec2.0', 'mintrec2', 'MIntRec2.0'],
  ['MELD', 'meld', 'MELD'],
  ['IEMOCAP', 'iemocap', 'IEMOCAP'],
  ['MELD-DA', 'meld_da', 'MELD-DA'],
  ['IEMOCAP-DA', 'iemocap_da', 'IEMOCAP-DA'],
  ['MOSI', 'mosi', 'MOSI'],
  ['CH-SIMS v2.0', 'ch_sims_v2', 'CH-SIMS v2.0'],
  ['UR-FUNNY-v2', 'ur_funny_v2', 'UR-FUNNY-v2'],
  ['MUStARD', 'mustard', 'MUStARD'],
  ['Anno-MI (client)', 'anno_mi_client', 'Anno-MI (client)'],
  ['Anno-MI (therapist)', 'anno_mi_therapist', 'Anno-MI (therapist)'],
];

function canonicalModel(raw: string): string {
  const s = raw.replace(/^(?:LLMs|MLLMs)\s+/, '').trim();
  if (s === 'LLaVA-ov-7B') return 'LLaVA-OV-7B';
  if (s === 'Internlm-2.5-7B') return 'InternLM-2.5-7B';
  return s;
}

function parseMmlaTable(section: string, setting: string, perBlock: number): LeaderboardRow[] {
  const byModel = new Map<string, { acc: Record<string, number>; wf1: number[] }>();
  const blocks = section.split(/Datasets\s+/).slice(1);
  const expectedBlocks = 12 / perBlock;
  if (blocks.length < expectedBlocks) throw new Error(`Expected ${expectedBlocks} dataset blocks for ${setting}, found ${blocks.length}`);

  const numGroup = Array.from({ length: perBlock * 6 }, () => '(\\d+\\.\\d+)').join('\\s+');
  const rowRe = new RegExp(`^\\s*(?:(?:LLMs|MLLMs)\\s+)?([A-Za-z][A-Za-z0-9._-]+)\\s+${numGroup}\\s*$`);

  for (let b = 0; b < expectedBlocks; b++) {
    const blockLines = blocks[b].split('\n');
    const header = blockLines[0];
    const keys: string[] = [];
    for (let j = 0; j < perBlock; j++) {
      const [label, key] = datasetMeta[b * perBlock + j];
      if (!header.includes(label)) throw new Error(`Missing dataset ${label} in ${setting} block ${b}`);
      keys.push(key);
    }
    for (const line of blockLines.slice(1)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const model = canonicalModel(m[1]);
      let entry = byModel.get(model);
      if (!entry) { entry = { acc: {}, wf1: [] }; byModel.set(model, entry); }
      for (let j = 0; j < perBlock; j++) {
        entry.acc[keys[j]] = Number(m[2 + j * 6]);
        entry.wf1.push(Number(m[2 + j * 6 + 1]));
      }
    }
  }

  const rows: LeaderboardRow[] = [];
  for (const [model, data] of byModel) {
    if (Object.keys(data.acc).length !== 12) continue;
    const accVals = Object.values(data.acc);
    const score = Number((accVals.reduce((a, b) => a + b, 0) / 12).toFixed(2));
    const wf1 = Number((data.wf1.reduce((a, b) => a + b, 0) / 12).toFixed(2));
    rows.push({ model, setting, score, metrics: { ...data.acc, wf1 } });
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'mmla',
  static: 'paper',
  url: 'https://github.com/thuiar/MMLA',
  feed,
  terms: 'NeurIPS publishes the paper at https://proceedings.neurips.cc/ and the authors publish code at https://github.com/thuiar/MMLA.',
  aliases: {
    'MiniCPM-V-2.6-8B': 'minicpm-v-2-6',
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
    'LLaVA-OV-72B': 'llava-onevision-72b',
  },
  headline: 'The paper reports no overall score across its 12 datasets, so this is the plain mean of accuracy across all 12 datasets.',
  parts: Object.fromEntries(datasetMeta.map(([, k, name]) => [k, { name, unit: '%' }])),
  stats: {
    wf1: { name: 'Mean weighted F1', unit: '%', better: 'higher', note: 'Plain mean of weighted F1 across all 12 datasets.' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const t6 = pdf.split('Table 6: Full experimental results on the MMLA benchmark using zero-shot inference.')[1]
      ?.split('Table 7: Full experimental results on the MMLA benchmark using supervised fine-tuning.')[0];
    const t7 = pdf.split('Table 7: Full experimental results on the MMLA benchmark using supervised fine-tuning.')[1]
      ?.split('Table 8: Full experimental results on the MMLA benchmark using instruction tuning.')[0];
    const t8 = pdf.split('Table 8: Full experimental results on the MMLA benchmark using instruction tuning.')[1]
      ?.split('Table 9: Primary hyperparameters')[0];
    if (!t6 || !t7 || !t8) throw new Error('Missing MMLA Tables 6, 7, or 8');
    const rows = [
      ...parseMmlaTable(t6, 'Zero-shot', 3),
      ...parseMmlaTable(t7, 'Supervised fine-tuning', 3),
      ...parseMmlaTable(t8, 'Instruction tuning', 2),
    ];
    return checked(rows, 40);
  },
};

export default board;
