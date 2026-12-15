import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  if (/^Claude 3\.5$/i.test(raw)) return 'Claude 3.5 Sonnet (snapshot unspecified)';
  if (/^Command-R\+$/i.test(raw)) return 'Command R+';
  if (/^Nova-Pro$/i.test(raw)) return 'Amazon Nova Pro';
  return guardSnapshot(raw);
}

const board: Leaderboard = {
  benchmark: 'xrag-crosslingual',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.849/',
  feed: 'https://aclanthology.org/2025.findings-emnlp.849.pdf',
  terms: 'Table 4 from the XRAG paper in Findings of EMNLP 2025 (CC BY 4.0).',
  headline: 'Average cross-lingual QA accuracy across En, De, Es, Zh, and Ar queries over English documents.',
  stats: {
    en: { name: 'English Query', unit: '%' },
    de: { name: 'German Query', unit: '%' },
    es: { name: 'Spanish Query', unit: '%' },
    zh: { name: 'Chinese Query', unit: '%' },
    ar: { name: 'Arabic Query', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Query\.\s*Lang\.\s+En\s+De\s+Es\s+Zh\s+Ar\s+Avg\./, /Table 4:|as the question/, 5000);
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const right = rawLine.slice(58).trim();
      const m = right.match(/^(.+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const name = cleanCell(m[1]);
      if (!name || isRefRow(name)) continue;
      rows.push({
        model: normalizeModel(name),
        score: Number(m[7]),
        metrics: {
          en: Number(m[2]),
          de: Number(m[3]),
          es: Number(m[4]),
          zh: Number(m[5]),
          ar: Number(m[6]),
        },
      });
    }
    return rows;
  },
};

export default board;
