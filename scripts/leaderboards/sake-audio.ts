import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.16917';

// Exact LALM backbones explicitly defined in Section 4 ("Experimental Settings").
const MODEL_MAP: Record<string, string> = {
  DeSTA: 'DeSTA2.5-Audio',
  Qwen: 'Qwen2-Audio-7B-Instruct',
  AF: 'Audio Flamingo 3',
};

const METRIC_KEY: Record<string, string> = {
  reliability: 'reliability',
  generality: 'generality',
  'audio locality': 'audioLocality',
  'text locality': 'textLocality',
  portability: 'portability',
};

export default {
  benchmark: 'sake-audio',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SAKE (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  headline: 'The paper reports five editing metrics separately, so this is the unweighted mean (%) across Reliability, Generality, Audio Locality, Text Locality, and Portability from Table 2 for each LALM and editing method.',
  harnesses: 'system',
  parts: {
    reliability: { name: 'Reliability', group: 'Metric' },
    generality: { name: 'Generality', group: 'Metric' },
    audioLocality: { name: 'Audio Locality', group: 'Metric' },
    textLocality: { name: 'Text Locality', group: 'Metric' },
    portability: { name: 'Portability', group: 'Metric' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /Performance \(%\) of editing methods/i.test(x.caption),
    );
    if (!t) throw new Error('sake-audio: Table 2 not found');

    const header = t.rows[0] ?? [];
    const methods = header.slice(2).map((h) => h.trim()).filter(Boolean);
    if (methods.length < 8) throw new Error(`sake-audio: expected 8 editing methods, got ${methods.length}`);

    // Group metric scores by (model, method).
    const grouped = new Map<string, Record<string, number>>();
    for (const r of t.rows.slice(1)) {
      const modRaw = (r[0] ?? '').trim();
      const metRaw = (r[1] ?? '').replace(/\([^)]*\)/g, '').trim().toLowerCase();
      const mk = METRIC_KEY[metRaw];
      if (!modRaw || !mk) continue;
      for (let i = 0; i < methods.length; i++) {
        const v = firstNum(r[2 + i]);
        if (v === undefined) continue;
        const key = `${modRaw}\u0000${methods[i]}`;
        let rec = grouped.get(key);
        if (!rec) {
          rec = {};
          grouped.set(key, rec);
        }
        rec[mk] = round(v, 2);
      }
    }

    const rows: LeaderboardRow[] = [];
    const reqKeys = ['reliability', 'generality', 'audioLocality', 'textLocality', 'portability'];
    for (const [key, metrics] of grouped) {
      if (!reqKeys.every((k) => metrics[k] !== undefined)) continue;
      const [modRaw, harness] = key.split('\u0000');
      const score = round(reqKeys.reduce((a, k) => a + metrics[k], 0) / reqKeys.length, 2);
      rows.push({
        model: guardSnapshot(MODEL_MAP[modRaw] ?? modRaw),
        harness,
        score,
        metrics,
      });
    }
    if (rows.length < 24) throw new Error(`sake-audio: expected >=24 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
