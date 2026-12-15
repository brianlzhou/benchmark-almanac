// The source reports no overall score. The headline is the plain mean of the 4 parts, computed by this importer.
// InfoChartQA tests whether vision-language models answer questions on infographic charts and matching plain charts.
// Table 2 reports accuracy (%) for 20 models across four evaluated splits: text-based infographic, text-based plain,
// visual-element basic, and visual-element metaphor. Table 7 documents exact snapshots for proprietary and open models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://proceedings.neurips.cc/paper_files/paper/2025/file/c7bd72f33e4b0ce16d2bec720d1e1597-Paper-Datasets_and_Benchmarks_Track.pdf';

const board: Leaderboard = {
  benchmark: 'infochartqa',
  static: 'paper',
  url: 'https://github.com/CoolDawnAnt/InfoChartQA',
  feed,
  terms: 'NeurIPS publishes the paper at https://proceedings.neurips.cc/ and the authors publish code at https://github.com/CoolDawnAnt/InfoChartQA.',
  headline: 'The paper reports no overall score, so this is the plain mean of accuracy across the four chart question parts in Table 2.',
  aliases: {
    'OpenAI O4-mini': 'o4-mini',
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'gemini-2.5-pro-preview-03-25': 'gemini-2-5-pro-mar-2025',
    'gemini-2.5-flash-preview-04-17': 'gemini-2-5-flash-apr-2025',
    'Intern-VL3-78B': 'internvl3-78b',
    'Intern-VL3-8B': 'internvl3-8b',
    'Phi-4-multimodal-instruct': 'phi-4-multimodal',
    'Pixtral-12B-2409': 'pixtral-12b',
    'LLaVA OneVision Chat 72B': 'llava-onevision-72b',
    'LLaVA OneVision Chat 7B': 'llava-onevision-7b',
  },
  parts: {
    textInfographic: { name: 'Text-based infographic', group: 'Text-based', unit: '%' },
    textPlain: { name: 'Text-based plain', group: 'Text-based', unit: '%' },
    visualBasic: { name: 'Visual-element basic', group: 'Visual-element-based', unit: '%' },
    visualMetaphor: { name: 'Visual-element metaphor', group: 'Visual-element-based', unit: '%' },
  },
  stats: {
    textDelta: { name: 'Plain minus infographic drop', unit: '%', better: 'lower' },
    visualAvg: { name: 'Visual-element average', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 2: Evaluation results on InfoChartQA')[1]?.split('Figure 3: Example')[0];
    if (!section?.includes('Text-based') || !section.includes('Metaphor')) {
      throw new Error('Missing InfoChartQA Table 2');
    }
    const table7Names: Record<string, string> = {
      'GPT-4o': 'gpt-4o-2024-08-06',
      'Claude 3.5 Sonnet': 'claude-3-5-sonnet-20241022',
      'Gemini 2.5 Pro Preview': 'gemini-2.5-pro-preview-03-25',
      'Gemini 2.5 Flash Preview': 'gemini-2.5-flash-preview-04-17',
      'Phi-4': 'Phi-4-multimodal-instruct',
      'Pixtral': 'Pixtral-12B-2409',
      'Janus Pro': 'Janus-Pro-7B',
    };
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Za-z][^\n]*?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/gm;
    for (const m of section.matchAll(rowRe)) {
      const rawModel = m[1].trim();
      if (/^human/i.test(rawModel)) continue;
      const model = table7Names[rawModel] ?? rawModel;
      const [textInfographic, textPlain, textDelta, visualBasic, visualMetaphor, visualAvg] = m.slice(2).map(Number);
      const score = Number(((textInfographic + textPlain + visualBasic + visualMetaphor) / 4).toFixed(2));
      rows.push({
        model,
        score,
        metrics: { textInfographic, textPlain, textDelta, visualBasic, visualMetaphor, visualAvg },
      });
    }
    return checked(rows, 20);
  },
};

export default board;
