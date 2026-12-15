// KinshipQA evaluates multi-hop compositional kinship reasoning across 7 anthropological systems up to 6 hops.
// Table 4 reports Overall Exact Match (%) and Cat. 4 Other-5 Exact Match (%) across Zero-shot Direct, Zero-shot CoT,
// and Few-shot CoT protocols for 5 models; Table 3 reports Zero-shot Direct per-category and per-culture breakdowns.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  pdfText,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.274.pdf';

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^Claude-Haiku-4\.5$/i.test(s)) return 'Claude Haiku 4.5';
  if (/^Gemma3-27B$/i.test(s)) return 'Gemma-3-27B-IT';
  if (/^DeepSeek-R1(?:-32B)?$/i.test(s)) return 'DeepSeek-R1-Distill-Qwen-32B';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'kinshipqa',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.274/',
  feed: FEED,
  terms: 'Tables 3 and 4 from the KinshipQA Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  stats: {
    cat4Em: {
      name: 'Category 4 Exact Match (Other-5)',
      unit: '%',
      better: 'higher',
      note: 'Cultural-override Exact Match accuracy across the five non-descriptive kinship systems.',
    },
    eskSudEm: {
      name: 'Eskimo & Sudanese Exact Match',
      unit: '%',
      better: 'higher',
      note: 'Zero-shot Direct Exact Match accuracy on descriptive kinship systems (Table 3).',
    },
    other5Em: {
      name: 'Other-5 Systems Exact Match',
      unit: '%',
      better: 'higher',
      note: 'Zero-shot Direct Exact Match accuracy on the five cultural-override systems (Table 3).',
    },
    cat1Em: { name: 'Category 1 Exact Match', unit: '%', better: 'higher' },
    cat2Em: { name: 'Category 2 Exact Match', unit: '%', better: 'higher' },
    cat3Em: { name: 'Category 3 Exact Match', unit: '%', better: 'higher' },
    cat4F1: { name: 'Category 4 F1 (Other-5)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec3 = sliceBetween(
      text,
      /Table 3:\s*Main results on KinshipQA/,
      /Table 4:\s*Accuracy by protocol/,
      4000,
    );
    const sec4 = sliceBetween(
      text,
      /Overall \(%\)\s+Cat\.4 \(%\)/,
      /Avg\.\s+\d+\.\d+/,
      3000,
    );

    const t3 = new Map<string, Record<string, number>>();
    for (const line of sec3.split(/\r?\n/)) {
      const m = line
        .trim()
        .match(/^([A-Za-z][A-Za-z0-9._-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+[−-]\d+\.\d+\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*\(\d+\.\d+\)\s+(\d+\.\d+)\s*\((\d+\.\d+)\)$/);
      if (!m) continue;
      if (/^Avg\.?$/i.test(m[1])) continue;
      t3.set(mapModel(m[1]), {
        eskSudEm: Number(m[2]),
        other5Em: Number(m[3]),
        cat1Em: Number(m[4]),
        cat2Em: Number(m[5]),
        cat3Em: Number(m[6]),
        cat4F1: Number(m[8]),
      });
    }

    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec4.split(/\r?\n/)) {
      const left = rawLine.slice(0, 68).trim();
      const m = left.match(/^([A-Za-z][A-Za-z0-9._-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)$/);
      if (!m) continue;
      if (/^Avg\.?$/i.test(m[1])) continue;
      const model = mapModel(m[1]);
      const [dirOvl, cotOvl, fsOvl, dirCat4, cotCat4, fsCat4] = m.slice(2).map(Number);
      rows.push({
        model,
        setting: 'Zero-shot Direct',
        score: dirOvl,
        metrics: { cat4Em: dirCat4, ...(t3.get(model) ?? {}) },
      });
      rows.push({
        model,
        setting: 'Zero-shot CoT',
        score: cotOvl,
        metrics: { cat4Em: cotCat4 },
      });
      rows.push({
        model,
        setting: 'Few-shot CoT',
        score: fsOvl,
        metrics: { cat4Em: fsCat4 },
      });
    }
    if (rows.length < 15) throw new Error(`kinshipqa: expected 15 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
