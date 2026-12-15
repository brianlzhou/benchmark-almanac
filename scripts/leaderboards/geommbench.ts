// GeoMMBench evaluates multimodal models on 1,053 geoscience and remote sensing multiple-choice questions
// across four disciplines, six sensor modalities, and six task types. Table 2 reports overall test accuracy (%)
// alongside validation accuracy (%) and all 16 subgroup accuracies for text-only, open-source, and closed-source
// models plus GeoMMAgent. Random and Human Expert rows are skipped.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://openaccess.thecvf.com/content/CVPR2026/papers/Xiao_GeoMMBench_and_GeoMMAgent_Toward_Expert-Level_Multimodal_Intelligence_in_Geoscience_and_CVPR_2026_paper.pdf';

const colMeta: [string, string, string][] = [
  ['rs', 'Remote Sensing (RS)', 'Discipline'],
  ['pho', 'Photogrammetry (Pho.)', 'Discipline'],
  ['gis', 'GIS', 'Discipline'],
  ['gns', 'Geoscience (GNS.)', 'Discipline'],
  ['opt', 'Optical (Opt.)', 'Sensor'],
  ['dem', 'DEM', 'Sensor'],
  ['sar', 'SAR', 'Sensor'],
  ['hsi', 'Hyperspectral (HSI)', 'Sensor'],
  ['lid', 'LiDAR (LiD.)', 'Sensor'],
  ['the', 'Thermal (The.)', 'Sensor'],
  ['pri', 'Principle (Pri.)', 'Task'],
  ['per', 'Perception (Per.)', 'Task'],
  ['spa', 'Spatial (Spa.)', 'Task'],
  ['qua', 'Quantitative (Qua.)', 'Task'],
  ['tim', 'Temporal (Tim.)', 'Task'],
  ['app', 'Application (App.)', 'Task'],
];

const board: Leaderboard = {
  benchmark: 'geommbench',
  static: 'paper',
  url: 'https://geo-mm-agi.github.io',
  feed,
  terms: 'CVF provides open access to this conference paper at https://openaccess.thecvf.com/CVPR2026.',
  aliases: {
    'GPT-o1': 'o1',
    'InternVL 2.5-8B': 'internvl2-5-8b',
    'Phi-4-Multimodal': 'phi-4-multimodal',
    'Qwen2-VL-2B': 'qwen2-vl-2b-instruct',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
    'Qwen3-VL-4B': 'qwen3-vl-4b-instruct',
    'Qwen3-VL-8B': 'qwen3-vl-8b-instruct',
    'Qwen3-VL-30B': 'qwen3-vl-30b-a3b-instruct',
  },
  parts: {
    val: { name: 'Validation split', group: 'Split', unit: '%' },
    ...Object.fromEntries(colMeta.map(([k, name, group]) => [k, { name, group, unit: '%' }])),
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 2. Evaluation results of MLLMs and text-only LLM baselines')[0]?.split('\f').at(-1);
    if (!section?.includes('Results by Disciplines') || !section.includes('GeoMMAgent')) {
      throw new Error('Missing GeoMMBench Table 2');
    }
    const num18 = Array.from({ length: 18 }, () => '(\\d+\\.\\d+)').join('\\s+');
    const rowRe = new RegExp(`^\\s*([A-Za-z][^\\n]*?)\\s+${num18}\\s*$`, 'gm');
    const rows: LeaderboardRow[] = [];
    for (const m of section.matchAll(rowRe)) {
      let model = m[1].replace(/\s*\[\d+\]\s*/g, '').replace(/\s*\(ours\)\s*/i, '').trim();
      if (/^(?:random|human)/i.test(model)) continue;
      let setting: string | undefined;
      if (model === 'GPT-4 Text') { model = 'GPT-4'; setting = 'Text only'; }
      else if (model === 'GeoMMAgent') { setting = 'Tool-using agent'; }
      const vals = m.slice(2).map(Number);
      const metrics: Record<string, number> = { val: vals[0] };
      colMeta.forEach(([k], idx) => { metrics[k] = vals[idx + 2]; });
      rows.push({ model, setting, score: vals[1], metrics });
    }
    return checked(rows, 30);
  },
};

export default board;
