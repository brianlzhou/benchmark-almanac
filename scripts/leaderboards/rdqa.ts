import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1855.pdf';

const MODEL_MAP: Record<string, string> = {
  'Claude Opus 4.6': 'Claude Opus 4.6',
  'GPT-5.2': 'GPT-5.2',
  'GPT 5.2': 'GPT-5.2',
  'Gemini-3 Flash': 'Gemini 3 Flash',
  'Gemini 3 Flash': 'Gemini 3 Flash',
  'Qwen3.6 Plus': 'Qwen3.6-Plus',
  'Kimi K2.5': 'Kimi K2.5',
  'GLM4.7v': 'GLM-4.7V',
};

const PART_KEYS = ['dte', 'dmo', 'drv', 'vte', 'vmo', 'vrv', 'aie', 'amo', 'arv'] as const;

const board: Leaderboard = {
  benchmark: 'rdqa',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1855/',
  feed: FEED,
  terms: 'Table 3 from the RDQA EMNLP 2026 paper (2026.emnlp-main.1855, ACL Anthology, CC BY 4.0).',
  harnesses: 'system',
  parts: {
    dte: { name: 'Document Text Extraction (DTE)', group: 'Document', unit: '%' },
    dmo: { name: 'Document Multi-Operation (DMO)', group: 'Document', unit: '%' },
    drv: { name: 'Document Reasoning & Verification (DRV)', group: 'Document', unit: '%' },
    vte: { name: 'Video Target Extraction (VTE)', group: 'Video', unit: '%' },
    vmo: { name: 'Video Multi-Operation (VMO)', group: 'Video', unit: '%' },
    vrv: { name: 'Video Reasoning & Verification (VRV)', group: 'Video', unit: '%' },
    aie: { name: 'Audio Information Extraction (AIE)', group: 'Audio', unit: '%' },
    amo: { name: 'Audio Multi-Operation (AMO)', group: 'Audio', unit: '%' },
    arv: { name: 'Audio Reasoning & Verification (ARV)', group: 'Audio', unit: '%' },
  },
  stats: {
    plr: { name: 'Parametric Leakage Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 3:\s*Evaluation results on RDQA/, /Table 4:|For Kimi K2\.5/, 6000);
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s+\+\s+(.+?)\s{2,}(?:—|[\d.]+[BT]\s*\([^)]+\))\s+((?:(?:—|\d+(?:\.\d+)?%)\s+){10}(?:—|\d+(?:\.\d+)?%))\s*$/,
      );
      if (!m) continue;
      const harness = cleanCell(m[1]);
      const rawModel = cleanCell(m[2]);
      const toks = m[3].trim().split(/\s+/);
      if (toks.length !== 11) continue;
      const numOf = (t: string) => (t === '—' ? undefined : Number(t.replace(/%$/, '')));
      const score = numOf(toks[10]);
      if (score === undefined || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < PART_KEYS.length; i++) {
        const v = numOf(toks[i]);
        if (v !== undefined && Number.isFinite(v)) metrics[PART_KEYS[i]] = round(v, 1);
      }
      const plr = numOf(toks[9]);
      if (plr !== undefined && Number.isFinite(plr)) metrics.plr = round(plr, 1);
      rows.push({
        model: MODEL_MAP[rawModel] ?? guardSnapshot(rawModel),
        harness,
        score: round(score, 1),
        metrics,
      });
    }

    if (rows.length < 13) throw new Error(`rdqa: expected 13 rows from Table 3, got ${rows.length}`);
    return rows;
  },
};

export default board;
