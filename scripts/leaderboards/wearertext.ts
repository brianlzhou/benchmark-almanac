import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.2184.pdf';

const MODEL_MAP: Record<string, string> = {
  'Seed-1.6': 'Doubao-Seed-1.6',
  'LLaVA-NeXT-Video': 'LLaVA-NeXT-Video-7B',
  'MINICPM-V-4.5': 'MiniCPM-V-4.5',
  'MOLMO-2-8B': 'Molmo-2-8B',
};

const board: Leaderboard = {
  benchmark: 'wearertext',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2184/',
  feed: FEED,
  terms: 'Table 3 from the WearerText EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall VerEval average score (%) across all 13 first-person scene text tasks on WearerText (Table 3), with all 13 tasks in parts.',
  parts: {
    dtr: { name: 'L1.1 Dynamic Text Recognition (DTR)', group: 'L1 Perception', unit: '%' },
    dtl: { name: 'L1.2 Dynamic Text Localization (DTL)', group: 'L1 Perception', unit: '%' },
    qte: { name: 'L2.1 Query-Targeted Extraction (QTE)', group: 'L2 Understanding', unit: '%' },
    cf: { name: 'L2.2 Content Filtering (CF)', group: 'L2 Understanding', unit: '%' },
    clu: { name: 'L2.3 Contextual Link Understanding (CLU)', group: 'L2 Understanding', unit: '%' },
    ssi: { name: 'L2.4 Semantic State Inference (SSI)', group: 'L2 Understanding', unit: '%' },
    wsi: { name: 'L2.5 Wearer Scene Integration (WSI)', group: 'L2 Understanding', unit: '%' },
    hii: { name: 'L3.1 High-level Intent Inference (HII)', group: 'L3 Reasoning', unit: '%' },
    aip: { name: 'L3.2 Action-Instruction Planning (AIP)', group: 'L3 Reasoning', unit: '%' },
    sts: { name: 'L3.3 Structured Text Synthesis (STS)', group: 'L3 Reasoning', unit: '%' },
    stn: { name: 'L3.4 Spatio-Temporal Navigation (STN)', group: 'L3 Reasoning', unit: '%' },
    goc: { name: 'L3.5 Goal-Oriented Comparison (GOC)', group: 'L3 Reasoning', unit: '%' },
    vtd: { name: 'L3.6 Viewpoint Trajectory Description (VTD)', group: 'L3 Reasoning', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 3:\s*Overall VerEval scores/, /Table 4:|Figure \d+:|\n\s*4\.2\s/, 5000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-]{2,25})\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const v = m.slice(2, 16).map(Number);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: v[13],
        metrics: {
          dtr: v[0],
          dtl: v[1],
          qte: v[2],
          cf: v[3],
          clu: v[4],
          ssi: v[5],
          wsi: v[6],
          hii: v[7],
          aip: v[8],
          sts: v[9],
          stn: v[10],
          goc: v[11],
          vtd: v[12],
        },
      });
    }
    if (rows.length < 18) throw new Error(`WearerText Table 3 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
