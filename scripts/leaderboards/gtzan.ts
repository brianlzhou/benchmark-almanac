// GTZANGenre, the GTZAN row of Qwen's music table and the genre accuracy
// column of CLaMP 3 Table 10 all score the ten-class genre task.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { audioScores, audioStats } from '../lib/boards/doi-audio-mteb.ts';
import { sourceTable, numberIn, reviewedTable } from '../lib/boards/doi-source-table.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://mteb-leaderboard-backend.hf.space/v1/tasks/GTZANGenre/scores';
const sources = {
  qwen: {
    name: 'Qwen3-Omni',
    url: 'https://huggingface.co/Qwen/Qwen3-Omni-30B-A3B-Instruct',
    feed: 'https://huggingface.co/Qwen/Qwen3-Omni-30B-A3B-Instruct/raw/main/README.md',
    terms: 'Qwen publishes the model card on Hugging Face with the license name Apache 2.0.',
  },
  clamp: {
    name: 'CLaMP 3',
    url: 'https://aclanthology.org/2025.findings-acl.133/',
    feed: 'https://aclanthology.org/2025.findings-acl.133.pdf',
    terms: 'The authors publish their MARBLE comparison in Findings of ACL 2025.',
  },
};

async function marble() {
  const lines = (await pdfText(sources.clamp.feed)).normalize('NFKC').split('\n').map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
  const tables = lines.flatMap((s, i) => s === 'MTT GS GTZAN EMO Nsynth Nsynth VocalSet VocalSet'
    ? [lines.slice(i, i + 14).map(l => l.split(' '))] : []);
  const table = reviewedTable(tables, '174f9dad639b340c714c');
  // pdftotext places each superscript c2 and the subscript for its training order on separate lines.
  const names = ['MERT (mean)', 'CLAP', 'TTMR++', 'CLaMP 3 (as)', 'CLaMP 3 (sa)', 'CLaMP 3 (c2, sa)',
    'CLaMP 3 (assa)', 'CLaMP 3 (saas)', 'CLaMP 3 (c2, saas)'];
  return table.slice(3).filter(cells => cells.length >= 11).map((cells, i) => ({
    model: names[i], setting: 'MARBLE linear probe', score: numberIn(cells.at(-7)! + 'e2'), source: 'clamp',
  }));
}

export default {
  benchmark: 'gtzan',
  url: 'https://leaderboard.mteb.org/tasks/GTZANGenre',
  feed,
  host: 'MTEB',
  terms: 'MTEB makes task results available through its public leaderboard API.',
  headline: 'The score is ten-class genre accuracy as a percentage. MTEB uses five-fold classification on embeddings. MARBLE uses a linear probe. Qwen reports its own model comparison.',
  stats: audioStats,
  sources,
  async fetch() {
    const mteb = await audioScores(feed, 'GTZANGenre');
    const t = await sourceTable(sources.qwen.feed, '87a7e023df21a353ee3f');
    // Qwen also quotes 87.9 for an unnamed CLaMP 3 variant. The original paper
    // supplies the six named variants, so the rounded citation adds no new system.
    if (t[2][1] !== '87.9 (CLaMP 3)') throw new Error('Changed GTZAN comparison');
    const qwen = t[0].slice(2).map((model, i) => ({
      model, setting: 'Qwen3-Omni music comparison', score: numberIn(t[2][i + 2]), source: 'qwen',
    }));
    return checked([...mteb, ...qwen, ...await marble()], 88);
  },
} satisfies Leaderboard;
