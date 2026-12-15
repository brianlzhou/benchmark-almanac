import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Include the model list, protocol notes and captions in the source check.
const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'isobench',
  paper: '2404.01266',
  terms: 'Results from Table 8, Table 2, Table 3, Table 4, Table 5 of arXiv:2404.01266. The paper lists CC BY 4.0.',
  headline:
    'Table 8 reports IsoBench average accuracy for images and the authors’ best text representations across four subjects. Tables 2 to 5 give the individual tasks. The authors use zero-shot prompts.',
  aliases: { 'gemini-pro-vision': 'gemini-1-0-pro-vision' },
  parts: {
    scienceImage: { name: 'Science Image', unit: '%', better: 'higher', group: 'Subject' },
    mathematicsImage: { name: 'Mathematics Image', unit: '%', better: 'higher', group: 'Subject' },
    algorithmsImage: { name: 'Algorithms Image', unit: '%', better: 'higher', group: 'Subject' },
    gamesImage: { name: 'Games Image', unit: '%', better: 'higher', group: 'Subject' },
    evenOddFunctionImage: { name: 'Even/Odd Function Image', unit: '%', better: 'higher', group: 'Mathematics' },
    convexConcaveFunctionImage: { name: 'Convex/Concave Function Image', unit: '%', better: 'higher', group: 'Mathematics' },
    countBreakpointsImage: { name: 'Count Breakpoints Image', unit: '%', better: 'higher', group: 'Mathematics' },
    winnerIdentificationImage: { name: 'Winner Identification Image', unit: '%', better: 'higher', group: 'Games' },
    chessPuzzlesImage: { name: 'Chess Puzzles Image', unit: '%', better: 'higher', group: 'Games' },
    graphConnectivityImage: { name: 'Graph Connectivity Image', unit: '%', better: 'higher', group: 'Algorithms' },
    maximumFlowImage: { name: 'Maximum Flow Image', unit: '%', better: 'higher', group: 'Algorithms' },
    graphIsomorphismImage: { name: 'Graph Isomorphism Image', unit: '%', better: 'higher', group: 'Algorithms' },
    physicsImage: { name: 'Physics Image', unit: '%', better: 'higher', group: 'Science' },
    chemistryImage: { name: 'Chemistry Image', unit: '%', better: 'higher', group: 'Science' },
    scienceText: { name: 'Science Text', unit: '%', better: 'higher', group: 'Subject' },
    mathematicsTextLaTeX: { name: 'Mathematics Text (LaTeX)', unit: '%', better: 'higher', group: 'Subject' },
    mathematicsTextSymPy: { name: 'Mathematics Text (SymPy)', unit: '%', better: 'higher', group: 'Subject' },
    algorithmsTextLaTeX: { name: 'Algorithms Text (LaTeX)', unit: '%', better: 'higher', group: 'Subject' },
    algorithmsTextStory: { name: 'Algorithms Text (Story)', unit: '%', better: 'higher', group: 'Subject' },
    gamesTextANL: { name: 'Games Text (ANL)', unit: '%', better: 'higher', group: 'Subject' },
    gamesTextFEN: { name: 'Games Text (FEN)', unit: '%', better: 'higher', group: 'Subject' },
    gamesTextPGN: { name: 'Games Text (PGN)', unit: '%', better: 'higher', group: 'Subject' },
    evenOddFunctionLaTeX: { name: 'Even/Odd Function LaTeX', unit: '%', better: 'higher', group: 'Mathematics' },
    evenOddFunctionCode: { name: 'Even/Odd Function Code', unit: '%', better: 'higher', group: 'Mathematics' },
    convexConcaveFunctionLaTeX: { name: 'Convex/Concave Function LaTeX', unit: '%', better: 'higher', group: 'Mathematics' },
    convexConcaveFunctionCode: { name: 'Convex/Concave Function Code', unit: '%', better: 'higher', group: 'Mathematics' },
    countBreakpointsLaTeX: { name: 'Count Breakpoints LaTeX', unit: '%', better: 'higher', group: 'Mathematics' },
    countBreakpointsCode: { name: 'Count Breakpoints Code', unit: '%', better: 'higher', group: 'Mathematics' },
    winnerIdentificationANL: { name: 'Winner Identification ANL', unit: '%', better: 'higher', group: 'Games' },
    winnerIdentificationPGN: { name: 'Winner Identification PGN', unit: '%', better: 'higher', group: 'Games' },
    winnerIdentificationFEN: { name: 'Winner Identification FEN', unit: '%', better: 'higher', group: 'Games' },
    chessPuzzlesANL: { name: 'Chess Puzzles ANL', unit: '%', better: 'higher', group: 'Games' },
    chessPuzzlesPGN: { name: 'Chess Puzzles PGN', unit: '%', better: 'higher', group: 'Games' },
    chessPuzzlesFEN: { name: 'Chess Puzzles FEN', unit: '%', better: 'higher', group: 'Games' },
    graphConnectivityMath: { name: 'Graph Connectivity Math', unit: '%', better: 'higher', group: 'Algorithms' },
    graphConnectivityText: { name: 'Graph Connectivity Text', unit: '%', better: 'higher', group: 'Algorithms' },
    maximumFlowMath: { name: 'Maximum Flow Math', unit: '%', better: 'higher', group: 'Algorithms' },
    maximumFlowText: { name: 'Maximum Flow Text', unit: '%', better: 'higher', group: 'Algorithms' },
    graphIsomorphismMath: { name: 'Graph Isomorphism Math', unit: '%', better: 'higher', group: 'Algorithms' },
    graphIsomorphismText: { name: 'Graph Isomorphism Text', unit: '%', better: 'higher', group: 'Algorithms' },
    physicsText: { name: 'Physics Text', unit: '%', better: 'higher', group: 'Science' },
    chemistryText: { name: 'Chemistry Text', unit: '%', better: 'higher', group: 'Science' },
  },
  stats: { textGap: { name: 'Text minus image accuracy (percentage points)', unit: 'score' } },
  blocks: [
    {
      anchor: 'A3.T8',
      digest: 'bb2b6f415b851abf5466',
      rows: [2, 3, 4],
      model: 0,
      score: 13,
      figureDigest: '1edbe996d5378ba987c4',
      transpose: true,
      names: { '2': 'gpt-4-vision-preview', '3': 'gemini-pro-vision', '4': 'claude-3-opus-20240229' },
      setting: 'Zero-shot, image',
      metrics: { scienceImage: 1, mathematicsImage: 3, algorithmsImage: 6, gamesImage: 9, textGap: 15 },
      supplements: [
        {
          anchor: 'S2.T2',
          digest: 'd0ef77f18747bc935fca',
          rows: [2, 4, 6],
          model: 0,
          metrics: { evenOddFunctionImage: 1, convexConcaveFunctionImage: 4, countBreakpointsImage: 7 },
          transpose: true,
          figureDigest: 'a110ecc724fad2c0d182',
        },
        {
          anchor: 'S2.T3',
          digest: '9bcb2cee975c255c9cbf',
          rows: [2, 4, 6],
          model: 0,
          metrics: { winnerIdentificationImage: 1, chessPuzzlesImage: 5 },
          transpose: true,
          figureDigest: '8f3b7e327a077c789343',
        },
        {
          anchor: 'S2.T4',
          digest: '35e1953f204610a5d85d',
          rows: [2, 4, 6],
          model: 0,
          metrics: { graphConnectivityImage: 1, maximumFlowImage: 4, graphIsomorphismImage: 7 },
          transpose: true,
          figureDigest: 'b09d8b7db4a874d12f55',
        },
        {
          anchor: 'S2.T5',
          digest: 'd09d03c865a583aafac0',
          rows: [2, 4, 6],
          model: 0,
          metrics: { physicsImage: 1, chemistryImage: 3 },
          transpose: true,
          figureDigest: '2f608b42337dba7da1bd',
        },
      ],
    },
    {
      anchor: 'A3.T8',
      digest: 'bb2b6f415b851abf5466',
      rows: [2, 3, 5, 6, 7, 8],
      model: 0,
      score: 14,
      figureDigest: '1edbe996d5378ba987c4',
      transpose: true,
      names: {
        '2': 'gpt-4-0125-preview',
        '3': 'gemini-1.0-pro',
        '5': 'gpt-3.5-turbo-0125',
        '6': 'text-bison-001',
        '7': 'Mixtral-8x7B (instruction-tuned, IsoBench)',
        '8': 'Llama-2-70B (instruction-tuned, IsoBench)',
      },
      setting: 'Zero-shot, best text representation',
      metrics: {
        scienceText: 2,
        mathematicsTextLaTeX: 4,
        mathematicsTextSymPy: 5,
        algorithmsTextLaTeX: 7,
        algorithmsTextStory: 8,
        gamesTextANL: 10,
        gamesTextFEN: 11,
        gamesTextPGN: 12,
      },
      supplements: [
        {
          anchor: 'S2.T2',
          digest: 'd0ef77f18747bc935fca',
          rows: [2, 4, 3, 5, 7, 8],
          model: 0,
          metrics: {
            evenOddFunctionLaTeX: 2,
            evenOddFunctionCode: 3,
            convexConcaveFunctionLaTeX: 5,
            convexConcaveFunctionCode: 6,
            countBreakpointsLaTeX: 8,
            countBreakpointsCode: 9,
          },
          transpose: true,
          figureDigest: 'a110ecc724fad2c0d182',
        },
        {
          anchor: 'S2.T3',
          digest: '9bcb2cee975c255c9cbf',
          rows: [2, 4, 3, 5, 7, 8],
          model: 0,
          metrics: {
            winnerIdentificationANL: 2,
            winnerIdentificationPGN: 3,
            winnerIdentificationFEN: 4,
            chessPuzzlesANL: 6,
            chessPuzzlesPGN: 7,
            chessPuzzlesFEN: 8,
          },
          transpose: true,
          figureDigest: '8f3b7e327a077c789343',
        },
        {
          anchor: 'S2.T4',
          digest: '35e1953f204610a5d85d',
          rows: [2, 4, 3, 5, 7, 8],
          model: 0,
          metrics: {
            graphConnectivityMath: 2,
            graphConnectivityText: 3,
            maximumFlowMath: 5,
            maximumFlowText: 6,
            graphIsomorphismMath: 8,
            graphIsomorphismText: 9,
          },
          transpose: true,
          figureDigest: 'b09d8b7db4a874d12f55',
        },
        {
          anchor: 'S2.T5',
          digest: 'd09d03c865a583aafac0',
          rows: [2, 4, 3, 5, 7, 8],
          model: 0,
          metrics: { physicsText: 2, chemistryText: 4 },
          transpose: true,
          figureDigest: '2f608b42337dba7da1bd',
        },
      ],
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== '430e382ddd2d650178abd5bb02cc68b881f32a42b6b2c6ba4be60b94518b6d40'
    )
      throw Error('The paper changed. Review the model labels, settings and results.');
    const rows = publishedRows(html, source.blocks);
    if (rows.length !== 9) throw Error('Unexpected paper row count');

    return rows;
  },
};
export default board;
