// The source reports no overall score. The headline is the plain mean of the 5 parts, computed by this importer.
// OrigamiSpace tests spatial reasoning from origami diagrams across five multiple-choice tasks: Pattern Prediction,
// Multi-step Spatial Reasoning, Spatial Pose Localization, Layering Relationship, and Geometric Change.
// Table 1 reports accuracy (%) for 13 multimodal models. Human baseline rows are skipped.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://proceedings.neurips.cc/paper_files/paper/2025/file/d2a7441f07da2c504b280c6bb583709b-Paper-Conference.pdf';

const board: Leaderboard = {
  benchmark: 'origamispace',
  static: 'paper',
  url: 'https://proceedings.neurips.cc/paper_files/paper/2025/hash/d2a7441f07da2c504b280c6bb583709b-Abstract-Conference.html',
  feed,
  terms: 'NeurIPS publishes the paper at https://proceedings.neurips.cc/paper_files/paper/2025/hash/d2a7441f07da2c504b280c6bb583709b-Abstract-Conference.html.',
  headline: 'The paper reports no overall score in Table 1, so this is the plain mean of accuracy across the five spatial reasoning tasks.',
  parts: {
    pattern: { name: 'Pattern Prediction', unit: '%' },
    multistep: { name: 'Multi-step Spatial Reasoning', unit: '%' },
    pose: { name: 'Spatial Pose Localization', unit: '%' },
    layering: { name: 'Layering Relationship', unit: '%' },
    geometric: { name: 'Geometric Change', unit: '%' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 1: Accuracy (%) of various MLLMs on different spatial reasoning tasks.')[0]?.split('\f').at(-1);
    if (!section?.includes('Pattern') || !section.includes('Geometric')) {
      throw new Error('Missing OrigamiSpace Table 1');
    }
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Za-z][^\n]*?)\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s*$/gm;
    for (const m of section.matchAll(rowRe)) {
      const rawModel = m[1].trim();
      if (/^human/i.test(rawModel)) continue;
      const model = /^Gemini2\.5-Flash$/i.test(rawModel) ? 'Gemini2.5-Flash (snapshot unspecified)' : rawModel;
      const [pattern, multistep, pose, layering, geometric] = m.slice(2).map(Number);
      const score = Number(((pattern + multistep + pose + layering + geometric) / 5).toFixed(2));
      rows.push({ model, score, metrics: { pattern, multistep, pose, layering, geometric } });
    }
    return checked(rows, 13);
  },
};

export default board;
