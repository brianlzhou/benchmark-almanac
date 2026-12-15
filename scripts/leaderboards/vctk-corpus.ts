// Vyas et al., CVPR 2026. VCTK is the speech-to-transcript retrieval benchmark.
// Read its A→T Recall@1, never Avg Retrieval across several datasets. Tables 2
// and 17 give the comparisons, and Meta's README identifies the released weights.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://raw.githubusercontent.com/facebookresearch/perception_models/HEAD/README.md';
const cvpr = 'https://openaccess.thecvf.com/content/CVPR2026/';
const paper = cvpr + 'papers/Vyas_Pushing_the_Frontier_of_Audiovisual_Perception_with_Large-Scale_Multimodal_Correspondence_CVPR_2026_paper.pdf';
const supplement = cvpr + 'supplemental/Vyas_Pushing_the_Frontier_CVPR_2026_supplemental.pdf';
const baselines = ['AFlamingo2', 'ImageBind', 'CLAP-Fusion', 'CLAP', 'LangBind', 'M2D-CLAP', 'MS-CLAP23', 'GRAM'];
const sizes = ['S', 'B', 'L'];
const variants = sizes.map(size => 'PEAV ' + size + '-OOD');

function recall(cell: string) {
  if (!/^\d+(\.\d+)?$/.test(cell) || Number(cell) > 100) throw new Error('Invalid VCTK recall');
  return Number(cell);
}

function checkpoints(readme: string) {
  const tables = markdownTables(readme).filter(([head]) => head.includes('VCTK A→T'));
  if (tables.length !== 1) throw new Error('Missing or ambiguous PE-AV results');
  const [head, ...data] = tables[0];
  const index = (name: string) => {
    const i = head.indexOf(name);
    if (i < 0 || i !== head.lastIndexOf(name)) throw new Error(`Missing or duplicate PE-AV column: ${name}`);
    return i;
  };
  const checkpoint = index('Checkpoint'), model = index('Model'), score = index('VCTK A→T');
  const runs = new Map<string, LeaderboardRow>();
  for (const cells of data) {
    const match = cells[model]?.match(/^AV ([SBL]) (16 frames|all frames)$/);
    if (cells.length !== head.length || !match) throw new Error('PE-AV frame setting changed');
    const [, size, frames] = match;
    const name = cells[checkpoint];
    const weight = ['small', 'base', 'large'][sizes.indexOf(size)];
    // Supplement Table 15 defines all frames as 30 fps.
    const key = (frames === '16 frames' ? '16 Frames' : '30 FPS') + ' PEAV ' + size;
    if (name !== 'pe-av-' + weight + (frames === '16 frames' ? '-16-frame' : '') || runs.has(key)) {
      throw new Error('PE-AV checkpoint changed or repeated');
    }
    runs.set(key, { model: name, score: recall(cells[score]), setting: `Audio to text, ${frames}` });
  }
  if (runs.size !== 6) throw new Error('Missing PE-AV checkpoint');
  return runs;
}

function results(pdf: string, full: boolean) {
  const pages = pdf.split('\f');
  if (full && !/Encode all frames at 30 FPS/.test(pages[12])) throw new Error('PE-AV sampling protocol changed');
  const page = pages[full ? 13 : 4]?.replace(/[ \t]+/g, ' ') ?? '';
  const caption = full ? 'Table 17. Full Zero-Shot Retrieval Results.' : 'Table 2. Zero-Shot Audio Results.';
  const [table, note, duplicate] = page.split(caption);
  const header = full
    ? 'Valor A+V→T Valor T→A+V VCTK A→T V→A A→V'
    : 'Valor T→A [10] Valor T→V [10] VCTK A→T [49] V→A [9]';
  if (duplicate !== undefined || !note || !/recall@1/i.test(note) || !table.includes(header) ||
      !full && !(table.includes('A-Enc Params.') && table.includes('Data (M) Avg Retrieval'))) {
    throw new Error(`VCTK retrieval columns changed in ${caption}`);
  }
  const runs = new Map<string, { score: number; metrics?: Record<string, number> }>();
  const sections = table.trim().split(/\n *(Baselines|16 Frames|30 FPS) *\n/);
  if (sections.length !== 7 || [sections[1], sections[3], sections[5]].join('|') !== 'Baselines|16 Frames|30 FPS') {
    throw new Error('VCTK evaluation groups changed');
  }
  const pe = sizes.map(size => 'PEAV ' + size);
  const expected = [
    full ? baselines.slice(0, -1) : baselines, pe,
    [...(full ? variants : variants.slice(-1)), 'PEAV S', 'PEAV B', 'PEAV L (PT)', 'PEAV L'],
  ];
  expected.forEach((labels, i) => {
    const group = sections[2 * i + 1];
    const lines = sections[2 * i + 2].trim().split(/\n+/);
    if (lines.length !== labels.length) throw new Error(`Unexpected VCTK rows under ${group}`);
    lines.forEach((line, j) => {
      const fields = line.trim().split(' ');
      const cells = fields.splice(full ? -33 : -26);
      const model = fields.join(' ').replace(/ \[\d+\]$/, '').replace(/^ImgBind$/, 'ImageBind').replace(/^MS-CLAP23[’']$/, 'MS-CLAP23');
      if (model !== labels[j] || cells.slice(full ? 0 : 2).some(v => !/^(?:-|\d+(?:\.\d+)?)$/.test(v))) {
        throw new Error(`Unexpected VCTK row under ${group}: ${model}`);
      }
      // Table 2 begins with audio encoder size, training data, and Avg Retrieval.
      // Table 17 has 18 retrieval directions before the VCTK column.
      const score = recall(cells[full ? 18 : 9]);
      let metrics;
      if (!full) {
        if (!/^\d*\.\d+B$/.test(cells[0]) || !/^\d+(?:\.\d+)?$/.test(cells[1])) throw new Error('VCTK metadata changed');
        metrics = { audioEncoderParams: Number(cells[0].slice(0, -1)), trainingData: Number(cells[1]) };
      }
      runs.set(group + ' ' + model, { score, metrics });
    });
  });
  return runs;
}

const board: Leaderboard = {
  benchmark: 'vctk-corpus',
  url: 'https://github.com/facebookresearch/perception_models#audio-visual-benchmarks',
  feed, host: 'Meta', static: 'paper',
  terms: 'Meta publishes the PE-AV retrieval results in its repository and the open CVPR proceedings.',
  stats: {
    audioEncoderParams: { name: 'Audio encoder parameters', unit: 'billions' },
    trainingData: { name: 'Training data', unit: 'millions', note: 'The Data (M) column in Table 2.' },
  },
  async fetch() {
    const released = checkpoints(await fetchText(feed));
    const main = results(await pdfText(paper), false);
    const full = results(await pdfText(supplement), true);
    for (const [key, run] of main) {
      if (key !== 'Baselines GRAM' && run.score !== full.get(key)?.score) {
        throw new Error(`CVPR tables disagree on VCTK: ${key}`);
      }
    }
    const rows = Array.from(released, ([key, run]) => {
      const published = main.get(key);
      if (!published || published.score !== run.score) throw new Error(`README and CVPR disagree on VCTK: ${key}`);
      return { ...run, metrics: published.metrics };
    });
    // Preserve the positive decimals in both tables. The text on p. 6 calls baseline recall zero.
    const comparisons = baselines.map(model => ({
      model, setting: 'Audio to text', link: paper + '#page=5', ...main.get('Baselines ' + model)!,
    }));
    // OOD is the other completed fine-tuning protocol (p. 5). Omit pre-training alone (PT).
    const ood = variants.map(model => {
      const key = '30 FPS ' + model;
      return {
        model, setting: 'Audio to text, 30 fps, out-of-domain fine-tuning', link: supplement + '#page=14',
        score: full.get(key)!.score, metrics: main.get(key)?.metrics,
      };
    });
    return checked([...rows, ...comparisons, ...ood], 17);
  },
};

export default board;
