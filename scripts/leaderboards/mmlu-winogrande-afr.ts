// The source reports 11-language African averages separately across Belebele, Winogrande, and three MMLU medical sections. The headline is the unweighted mean across Winogrande and the three MMLU medical sections, computed by this importer.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  const s = cleanCell(raw)
    .replace(/^Llama 3 70B$/i, 'Llama-3-70B-Instruct')
    .replace(/^Llama 3 8B$/i, 'Llama-3-8B-Instruct')
    .replace(/^Aya 23$/i, 'Aya-23-35B')
    .replace(/^Phi 3 3B$/i, 'Phi-3-mini-4k-instruct')
    .replace(/^GPT-3\.5$/i, 'GPT-3.5-Turbo (snapshot unspecified)');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'mmlu-winogrande-afr',
  static: 'paper',
  url: 'https://ojs.aaai.org/index.php/AAAI/article/view/34996',
  feed: 'https://ojs.aaai.org/index.php/AAAI/article/download/34996/37151',
  terms: 'Table 1 from the African-language Winogrande and medical MMLU paper in AAAI 2025.',
  headline: 'Mean accuracy across Winogrande and three medical MMLU sections averaged over 11 African languages.',
  stats: {
    belebele: { name: 'Belebele 11-Lang Avg', unit: '%' },
    winogrande: { name: 'Winogrande 11-Lang Avg', unit: '%' },
    collegeMed: { name: 'MMLU College Medicine 11-Lang Avg', unit: '%' },
    clinicalKnow: { name: 'MMLU Clinical Knowledge 11-Lang Avg', unit: '%' },
    virology: { name: 'MMLU Virology 11-Lang Avg', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Average Performance \(all 11 African languages\)/, /Performance Gap \(English/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const left = rawLine.slice(0, 62).trimEnd();
      const m = left.match(/^\s*(.+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const name = cleanCell(m[1]);
      if (!name || isRefRow(name)) continue;
      const wino = Number(m[3]);
      const cm = Number(m[4]);
      const ck = Number(m[5]);
      const vir = Number(m[6]);
      rows.push({
        model: normalizeModel(name),
        score: round((wino + cm + ck + vir) / 4, 2),
        metrics: {
          belebele: Number(m[2]),
          winogrande: wino,
          collegeMed: cm,
          clinicalKnow: ck,
          virology: vir,
        },
      });
    }
    return rows;
  },
};

export default board;
