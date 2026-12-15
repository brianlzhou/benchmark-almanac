import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperTables, numberCell } from '../lib/boards/arxiv-throttled.ts';

// Table 13 is the full ten-task table. The main text also has a five-task table with similar headings.
async function readGlobalVQA(): Promise<LeaderboardRow[]> {
  const candidates = (await paperTables(board.feed)).filter(t =>
    t.length === 24 && t[1][1]?.text === 'Zoom Out' && t[22][0]?.text === 'Avg.');
  if (candidates.length !== 1) throw new Error('Expected exactly one full GlobalVQA results table');
  const table = candidates[0].map(row => row.map(cell => cell.text));
  const labels = ['Scene', 'Recog.', 'Emb.', 'Text', 'Jt. Scene', '+Text', 'SW', 'Identity', 'SW', 'Category',
    'PW', 'Verif.', 'HT', 'Det.', 'MC', 'Ident.', 'SC', 'Class.', 'HT', 'Class.', 'Avg.', ''];
  if (table.slice(2).some((row, i) =>
    row.length !== 14 || row[0] !== labels[i] || row[1] !== (i % 2 ? 'w/' : 'w/o')))
    throw new Error('GlobalVQA task or setting changed');
  const models = table[1].slice(2);
  if (models.length !== 12 || models.some(m => !m) || new Set(models).size !== models.length)
    throw new Error('Invalid GlobalVQA model list');
  const keys = Object.keys(board.parts!);
  return models.flatMap((model, j) => [0, 1].map(condition => {
    const read = (i: number) => {
      const value = numberCell(table[2 + 2 * i + condition][j + 2]);
      if (value < 0 || value > 100) throw new Error('GlobalVQA accuracy outside 0–100');
      return value;
    };
    const metrics = Object.fromEntries(keys.map((k, i) => [k, read(i)]));
    const score = read(10);
    // The paper prints tasks to one decimal place and their average to two.
    if (Math.abs(score - Object.values(metrics).reduce((a, b) => a + b, 0) / 10) > 0.056)
      throw new Error('GlobalVQA average and tasks disagree');
    const setting = condition ? 'Zero-shot, with zoom-out padding' : 'Zero-shot, without zoom-out padding';
    return { model, setting, score, metrics };
  }));
}

const board: Leaderboard = {
  "benchmark": "globalvqa",
  "url": "https://arxiv.org/html/2612.22627#A6.T13",
  "feed": "https://arxiv.org/html/2612.22627",
  "static": "paper",
  "terms": "The authors publish the results in Table 13 of their public arXiv paper.",
  "headline": "Table 13 gives the unweighted mean accuracy over ten tasks. The authors test each model with and without zoom-out padding.",
  "parts": {
    "scene": "Scene recognition",
    "embedded": "Embedded text recognition",
    "joint": "Joint scene and text recognition",
    "identity": "Scene-word identity match",
    "category": "Scene-word category match",
    "probe": "Probe word verification",
    "detection": "Hidden text detection",
    "choice": "Multiple-choice text identification",
    "sceneClass": "Scene category classification",
    "hiddenClass": "Hidden text classification"
  },
  "aliases": {
    "LLaVA1.5 7B": "llava-v1-5-7b",
    "LLaVA1.6 7B": "llava-v1-6-vicuna-7b",
    "Kimi-VL A3B": "kimi-vl-a3b-instruct",
    "Phi-4 MM": "phi-4-multimodal",
    "Llama3.2 11B": "llama-3-2-11b",
    "Gemma3 27B": "gemma-3-27b"
  },
  fetch: () => readGlobalVQA(),
};

export default board;
