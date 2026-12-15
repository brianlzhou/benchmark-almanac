import { pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.findings-emnlp.74.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2303.15445';

function mapModel(raw: string): string {
  const s = raw.trim();
  if (/^CLIP-VIT-L\/14$/i.test(s)) return 'CLIP ViT-L/14';
  if (/^CLIP-VIT-B\/32$/i.test(s)) return 'CLIP ViT-B/32';
  if (/^CLIP-RN50$/i.test(s)) return 'CLIP-RN50';
  if (/^CLIP-RN50x64$/i.test(s)) return 'CLIP-RN50x64';
  if (/^BLIP$/i.test(s)) return 'BLIP';
  if (/^BLIP2$/i.test(s)) return 'BLIP-2 (variant unspecified)';
  if (/^CoCa ViT-L-14$/i.test(s)) return 'CoCa ViT-L/14';
  return s;
}

export default {
  benchmark: 'irfl',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from IRFL (Findings of EMNLP 2023, Table 3), licensed under CC BY 4.0.',
  parts: {
    idiomFig: { name: 'Idiom (Figurative)', group: 'Figure of Speech', unit: '%', better: 'higher' },
    idiomFigLit: { name: 'Idiom (Figurative+Literal)', group: 'Figure of Speech', unit: '%', better: 'higher' },
    metaphor: { name: 'Metaphor', group: 'Figure of Speech', unit: '%', better: 'higher' },
    simileClosed: { name: 'Simile (Closed)', group: 'Figure of Speech', unit: '%', better: 'higher' },
    simileOpen: { name: 'Simile (Open)', group: 'Figure of Speech', unit: '%', better: 'higher' },
  },
  headline:
    'Mean zero-shot accuracy (%) averaged across all five categories of the IRFL mixed multimodal figurative language detection task (Idiom Figurative, Idiom Figurative+Literal, Metaphor, Simile Closed, and Simile Open) in Table 3 of the Findings of EMNLP 2023 paper, excluding Humans and ViLT (which could not evaluate idioms due to its 40-token limit). Higher is better.',
  aliases: {
    'CLIP ViT-L/14': 'clip-vit-large-patch14',
    'CLIP ViT-B/32': 'clip-vit-b-32',
    BLIP: 'blip',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Categories\s+Idiom\s+Metaphor\s+Simile/i, /Table 3:\s*Zero-shot models performance/i, 2500);

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      // Table 3 sits in the right column of a two-column page.
      const m = line.match(
        /\s{2,}(CLIP-VIT-L\/14|CLIP-VIT-B\/32|CLIP-RN50x64|CLIP-RN50|BLIP2|BLIP|CoCa ViT-L-14)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const [idiomFig, idiomFigLit, metaphor, simileClosed, simileOpen] = m.slice(2, 7).map(Number);
      rows.push({
        model: mapModel(m[1]),
        score: round((idiomFig + idiomFigLit + metaphor + simileClosed + simileOpen) / 5, 2),
        metrics: {
          idiomFig,
          idiomFigLit,
          metaphor,
          simileClosed,
          simileOpen,
        },
      });
    }

    if (rows.length !== 7) throw new Error(`irfl: expected 7 complete model rows in Table 3, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
