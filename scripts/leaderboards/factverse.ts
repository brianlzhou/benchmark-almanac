import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1323.pdf';

const BLENDS: Record<string, { model: string; models: string[] }> = {
  'Gemini + Flux': { model: 'Gemini + FLUX', models: ['Gemini (version unspecified)', 'FLUX'] },
  'GPT-4o + DALL-E': { model: 'GPT-4o + DALL-E 3', models: ['GPT-4o (snapshot unspecified)', 'DALL-E 3'] },
  'Qwen3-VL-30B + SD3': { model: 'Qwen3-VL-30B + SD3', models: ['Qwen3-VL-30B-A3B (variant unspecified)', 'Stable Diffusion 3'] },
};

const board: Leaderboard = {
  benchmark: 'factverse',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1323/',
  feed: FEED,
  terms: 'Table 2 from the FactVerse ACL 2026 paper (2026.acl-long.1323, ACL Anthology, CC BY 4.0).',
  stats: {
    ifc: { name: 'Image Factual Consistency (IFC)', unit: 'score', better: 'higher' },
    tfq: { name: 'Text Factual Quality (TFQ)', unit: 'score', better: 'higher' },
    sas: { name: 'Semantic Alignment Score (SAS)', unit: 'score', better: 'higher' },
    its: { name: 'Image-Text Synergy (ITS)', unit: 'score', better: 'higher' },
    cc: { name: 'Content Completeness (CC)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model Type\s+Model\s+IFC\s+TFQ\s+SAS\s+ITS\s+CC\s+AVG/, /Table 2:\s*Main Results on FactVerse/, 3000);
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(?:Unified Models|Composite Systems|Tool-Augmented Agents)\s+)?([A-Za-z][A-Za-z0-9.+\- ]+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]).replace(/^(?:Unified Models|Composite Systems|Tool-Augmented Agents)\s+/i, '');
      const metrics = {
        ifc: round(Number(m[2]), 1),
        tfq: round(Number(m[3]), 1),
        sas: round(Number(m[4]), 1),
        its: round(Number(m[5]), 1),
        cc: round(Number(m[6]), 1),
      };
      const score = round(Number(m[7]), 1);
      const blend = BLENDS[raw];
      if (blend) {
        rows.push({ model: blend.model, models: blend.models, score, metrics });
        continue;
      }
      const isAgent = /^(?:GPT-5|Gemini-2\.5)$/i.test(raw);
      rows.push({
        model: guardSnapshot(raw),
        ...(isAgent ? { setting: 'Tool-augmented' } : {}),
        score,
        metrics,
      });
    }

    if (rows.length < 10) throw new Error(`factverse: expected 10 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
