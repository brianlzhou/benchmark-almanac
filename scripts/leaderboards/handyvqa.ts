// HanDyVQA evaluates video models on 11,100 multiple-choice questions about fine-grained hand-object
// interactions across six question types. Table 3 reports zero-shot accuracy (%) on Action, Process,
// Location, State, and Parts, Average Precision (%) on Objects, and Avg. across the five accuracy categories.
// Random and Human rows are skipped.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://openaccess.thecvf.com/content/CVPR2026/papers/Tateno_HanDyVQA_A_Video_QA_Benchmark_for_Fine-Grained_Hand-Object_Interaction_Dynamics_CVPR_2026_paper.pdf';

const board: Leaderboard = {
  benchmark: 'handyvqa',
  static: 'paper',
  url: 'https://masatate.github.io/HanDyVQA-project-page/',
  feed,
  terms: 'CVF provides open access to this conference paper at https://openaccess.thecvf.com/CVPR2026.',
  aliases: {
    'mPLUG-Owl3-8B': 'mplug-owl3-7b',
  },
  parts: {
    action: { name: 'Action', unit: '%' },
    process: { name: 'Process', unit: '%' },
    objectsAp: { name: 'Objects (AP)', unit: '%' },
    location: { name: 'Location', unit: '%' },
    state: { name: 'State', unit: '%' },
    parts: { name: 'Parts', unit: '%' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 3. Comparison of zero-shot performance')[0]?.split('\f').at(-1);
    if (!section?.includes('Action') || !section.includes('Avg.*3')) {
      throw new Error('Missing HanDyVQA Table 3');
    }
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Za-z][^\n]*?)\s+(?:–|TimeSformer|Original|SigLIP)\s+(?:–|\d+x\d+)\s+\S+\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/gm;
    for (const m of section.matchAll(rowRe)) {
      let model = m[1].replace(/\*1/g, '').replace(/\s*\[\d+\]\s*/g, '').trim();
      if (/^(?:random|human)/i.test(model)) continue;
      let setting: string | undefined = 'Zero-shot';
      if (model === 'GPT-4o (text)') { model = 'GPT-4o'; setting = 'Zero-shot (text only)'; }
      else if (model === 'GPT-4o (vision)') { model = 'GPT-4o'; setting = 'Zero-shot (vision)'; }
      const [action, process, objectsAp, location, state, parts, score] = m.slice(2).map(Number);
      rows.push({
        model,
        setting,
        score,
        metrics: { action, process, objectsAp, location, state, parts },
      });
    }
    return checked(rows, 10);
  },
};

export default board;
