// Table for the released KH test set. Keep its three reported checkpoints apart.
// KHOB is printed text. UKTR repartitions the handwriting data into a different test set.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://huggingface.co/vattanac/khmer-ocr-crnn-ctc';
const board: Leaderboard = {
  benchmark: 'khmer-handwritten-dataset-4-2k', feed, url: feed, host: 'Vattanac Sim', static: 'paper',
  terms: 'The author publishes the evaluation on a public Hugging Face model card. This reads the results only.',
  headline: 'Cluster-aware grapheme character error rate on the 307 test lines in the released KH split.',
  stats: {
    exact: { name: 'Exact lines', unit: '%', better: 'higher' },
    training: { name: 'Handwriting training lines', unit: 'count' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const page = text(html);
    const table = tables(html).map(t => t.map(r => r.map(c => c.text)))
      .find(t => t[0]?.join('|') === 'Model|CER (%) ↓|Exact lines');
    const trained = page.match(/handwriting model was fine-tuned from the base checkpoint on ([\d,]+) real labelled lines/);
    const later = page.match(/later checkpoint trained the same way on ([\d,]+) lines,.*?scored an identical ([\d.]+)% CER/);
    if (!page.includes('307-line test split of the KH dataset') || !page.includes('cluster-aware grapheme CER') ||
        !table || table.length !== 3 || !trained || !later || table[1][0] !== 'Document model, no handwriting data' ||
        table[2][0] !== 'khmer_ocr_handwriting.pt' || table[2][1] !== later[2] || table[1][2] !== 'not measured' ||
        !table.slice(1).every(row => /^\d+\.\d+$/.test(row[1])) || !/^\d+\.\d+%$/.test(table[2][2])) {
      throw new Error('KH handwriting comparison changed');
    }
    const rows: LeaderboardRow[] = [
      { model: 'khmer_ocr_document.pt', score: Number(table[1][1]), setting: 'No handwriting data', metrics: { training: 0 } },
      { model: table[2][0], score: Number(table[2][1]), setting: trained[1] + ' training lines',
        metrics: { training: Number(trained[1].replaceAll(',', '')), exact: Number(table[2][2].slice(0, -1)) } },
      { model: 'Khmer OCR CRNN-CTC', score: Number(later[2]), setting: 'Later checkpoint, ' + later[1] + ' training lines',
        metrics: { training: Number(later[1].replaceAll(',', '')) } },
    ];
    return rows;
  },
};
export default board;
