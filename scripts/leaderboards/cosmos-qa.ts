// The demo page's former table is inside an HTML comment. Use the published
// test column in Table 3. Table 4 is a separate set of BERT experiments.
import type { Leaderboard } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/D19-1243.pdf';
const methods = ['Sliding Window', 'Stanford Attentive Reader', 'Gated-Attention Reader',
  'Co-Matching', 'Commonsense-RC', 'GPT-FT', 'BERT-FT', 'DMCN', 'BERT-FT Multiway'];

export function cosmosTable3(pdf: string) {
  const pages = pdf.split('\f').filter(page => /Table\s+3:\s+Comparison of varying approach(?:e)?s\s*\(Accuracy %\)/i.test(page));
  if (pages.length !== 1) throw new Error('Cosmos QA Table 3 caption missing or repeated');
  // In the ACL PDF, Poppler places two figure digits before the final A.
  const blocks = pages[0].match(/Model\s+Att\(P,\s*Q\)\s+Att\(P,\s*A\)\s+Att\(Q,\s*(?:55)?A\)\s+Pre-training LM\s+Dev\s+Test\s*[\s\S]*?Human\s+94\.0\s*Table\s+3:/gi) ?? [];
  if (blocks.length !== 1) throw new Error('Cosmos QA Table 3 header or human reference changed');
  const lines = blocks[0].split(/\r?\n/).map(line => line.trim().replace(/\s+/g, ' ')).filter(Boolean);
  const body = lines.filter(line => !/^(?:Model Att\(|Human |Table 3:)/.test(line));
  if (body.length !== methods.length) throw new Error('Cosmos QA Table 3 row count changed');
  const rows = body.map((line, i) => {
    const model = methods[i];
    const values = line.match(/ (\d+\.\d) (\d+\.\d)$/);
    if (!line.toLowerCase().startsWith(model.toLowerCase() + ' ') || !values ||
        (model === 'BERT-FT' && line.includes('Multiway'))) throw new Error('Invalid Cosmos QA Table 3 row');
    const dev = Number(values[1]), score = Number(values[2]);
    if (dev > 100 || score > 100) throw new Error('Invalid Cosmos QA accuracy');
    return {model, score, metrics: {dev}};
  });
  return checked(rows, methods.length);
}

const board: Leaderboard = {
  benchmark: 'cosmos-qa', static: 'paper', url: 'https://aclanthology.org/D19-1243/', feed,
  terms: 'The authors publish their evaluation in Table 3 at the ACL Anthology.',
  headline: 'Table 3 reports test accuracy on Cosmos QA. The development set is separate.',
  stats: {dev: {name: 'Development accuracy', unit: '%', better: 'higher'}},
  async fetch() { return cosmosTable3(await pdfText(feed)); },
};
export default board;
