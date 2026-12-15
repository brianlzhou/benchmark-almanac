import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedRows } from '../lib/boards/published-arxiv.ts';
import { parseLtxTablesRaw } from '../lib/boards/pb2-ax11-tables.ts';

const feed = 'https://arxiv.org/html/2502.10362';
const setting = 'Wu et al., CLaMP 3 · English text-to-music retrieval · SDD (706 recordings, 1,106 captions)';

export default {
  benchmark: 'song-describer',
  static: 'paper',
  host: 'Wu et al. (CLaMP 3)',
  url: 'https://arxiv.org/abs/2502.10362',
  feed,
  terms: 'Wu et al. report these results in Tables 2, 5 and 6 of CLaMP 3 (arXiv:2502.10362v3, CC BY 4.0).',
  headline: 'Wu et al. report mean reciprocal rank for English text-to-music retrieval on the full Song Describer Dataset. The authors flag potential training overlap for CLAP through MTG-Jamendo.',
  stats: {
    cosineSimilarity: {
      name: 'Mean caption–audio cosine similarity',
      unit: 'score',
      note: 'Table 5 measures the alignment of caption and recording embeddings within each model.',
    },
  },
  async fetch() {
    const html = await paperHtml(feed);
    if (!html.includes('arXiv:2502.10362v3 ') || !html.includes('Mean Reciprocal Rank (MRR)')) {
      throw new Error('Song Describer: changed paper edition or retrieval metric');
    }
    // The second half of each table is audio. The first numeric column there is SDD.
    // Subscripts name alignment orders. The c2 superscript denotes initialization from CLaMP 2.
    const rows = publishedRows(html, [
      {
        anchor: 'S3.T2', digest: '7c457f18be6aa3849402', figureDigest: '5921dd6aab6ec7a6b6da',
        rows: [8, 9, 10, 11], model: 0, score: 1, setting,
        names: { 8: 'CLAP', 9: 'TTMR++', 10: 'CLaMP 3_{sa}^{c2}', 11: 'CLaMP 3_{saas}' },
      },
      {
        anchor: 'A3.T6', digest: 'cacf1d62a8fb8ee413a7', figureDigest: '3c174545338d77320b1c',
        // The other two SDD rows repeat Table 2 exactly.
        rows: [10, 11, 13, 15], model: 0, score: 1, setting,
        names: { 10: 'CLaMP 3_{as}', 11: 'CLaMP 3_{sa}', 13: 'CLaMP 3_{assa}', 15: 'CLaMP 3_{saas}^{c2}' },
      },
    ]);
    // In this edition LaTeXML places the Table 5 grid just outside its caption figure.
    const sections = html.match(/<figure id="A1\.T5"[\s\S]*?<\/table>/g);
    if (sections?.length !== 1 ||
        createHash('sha256').update(sections[0]).digest('hex') !== '04137eb6f888bea7b825b77d135e30e787125cbe594d186fc7149e28ebe3e0b1') {
      throw new Error('Song Describer: changed Table 5');
    }
    const [table] = parseLtxTablesRaw(sections[0].replace('</figure>', '') + '</figure>');
    const labels = table.rows[7].slice(2, 6);
    const sdd = table.rows[8];
    if (labels.join('|') !== 'CLAP|TTMR++|CLaMP 3 c2 sa|CLaMP 3 saas' || sdd[0] !== 'SDD' || sdd[1] !== 'Caption') {
      throw new Error('Song Describer: changed model columns or dataset in Table 5');
    }
    return rows.map((row, i) => {
      if (i < labels.length) {
        if (!/^0\.\d+$/.test(sdd[i + 2])) throw new Error('Missing SDD alignment score');
        row.metrics = { cosineSimilarity: Number(sdd[i + 2]) };
      }
      row.link = feed + (i < labels.length ? '#S3.T2' : '#A3.T6');
      return row;
    });
  },
} satisfies Leaderboard;
