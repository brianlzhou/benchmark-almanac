import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.04098';

const MODEL_ALIAS: Record<string, string> = {
  'GPT-5.4-Mini': 'GPT-5.4-mini',
  'Qwen-3.5-Plus': 'Qwen3.5-Plus',
};

const board: Leaderboard = {
  benchmark: 'evid-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Tables 1 and 2 from the EVID-Bench paper (arXiv:2606.04098).',
  headline: 'Overall point-level forgery detection accuracy (%) across 9 manipulation task types on 222 videos (Table 1).',
  parts: {
    identitySwap: { name: 'Identity Swap', group: 'AI Generation' },
    syntheticInsertion: { name: 'Synthetic Insertion', group: 'AI Generation' },
    objectManipulation: { name: 'Object Manipulation', group: 'AI Generation' },
    selectiveOmission: { name: 'Selective Omission', group: 'Single-Source Editing' },
    causalInversion: { name: 'Causal Inversion', group: 'Single-Source Editing' },
    manipulativeMontage: { name: 'Manipulative Montage', group: 'Single-Source Editing' },
    narrativeFabrication: { name: 'Narrative Fabrication', group: 'Multi-Source Editing' },
    magnitudeManipulation: { name: 'Magnitude Manipulation', group: 'Multi-Source Editing' },
    contextualFabrication: { name: 'Contextual Fabrication', group: 'Multi-Source Editing' },
  },
  stats: {
    videoLevelAvg: { name: 'Video-level Accuracy', unit: '%', better: 'higher', note: 'Strict video-level overall detection accuracy (Table 2)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t1 = tables.find((t) => /Table\s*1\b/i.test(t.caption) && /Point-level accuracy/i.test(t.caption) && /manipulation/i.test(t.caption));
    if (!t1) throw new Error('evid-bench: Table 1 not found');

    const t2 = tables.find((t) => /Table\s*2\b/i.test(t.caption) && /Video-level accuracy/i.test(t.caption) && /manipulation/i.test(t.caption));
    const vidMap = new Map<string, number>();
    if (t2) {
      for (const r of t2.rows.slice(2)) {
        const m = r[0]?.trim() ?? '';
        const avg = firstNum(r[10]);
        if (m && avg !== undefined) vidMap.set(m.toLowerCase(), round(avg));
      }
    }

    const partKeys = [
      'identitySwap', 'syntheticInsertion', 'objectManipulation',
      'selectiveOmission', 'causalInversion', 'manipulativeMontage',
      'narrativeFabrication', 'magnitudeManipulation', 'contextualFabrication',
    ] as const;

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw) || /Series$/i.test(raw)) continue;
      const avg = firstNum(r[10]);
      if (avg === undefined) continue;

      const metrics: Record<string, number> = {};
      for (let i = 0; i < partKeys.length; i++) {
        const v = firstNum(r[i + 1]);
        if (v !== undefined) metrics[partKeys[i]] = round(v);
      }
      const vid = vidMap.get(raw.toLowerCase());
      if (vid !== undefined) metrics.videoLevelAvg = vid;

      const mapped = MODEL_ALIAS[raw] ?? guardSnapshot(raw);
      rows.push({ model: mapped, score: round(avg), metrics });
    }
    return rows;
  },
};

export default board;
