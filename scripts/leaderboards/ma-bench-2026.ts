import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.26586';

function normModel(raw: string, dateCol: string): string {
  const s = cleanText(raw);
  const d = cleanText(dateCol);
  if (s === 'GPT-4o' && d === '2024-11') return 'GPT-4o-2024-11-20';
  if (s === 'Gemini-2.5-Flash' && d === '2025-06') return 'Gemini 2.5 Flash (Jun 2025)';
  if (s === 'Qwen3-VL-8B + MA-Bench-Train') return 'Qwen3-VL-8B-MA-Bench-Train';
  if (s === 'Qwen3-VL-8B') return 'Qwen3-VL-8B (variant unspecified)';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'ma-bench-2026',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Main evaluation of MLLMs on closed-ended and open-ended micro-action understanding tasks (Table 2) in MA-Bench (arXiv:2603.26586, CC BY 4.0).',
  headline: 'Average closed-ended accuracy (%) across six micro-action recognition and relational tasks over 1,000 videos, alongside open-ended interpretive scores (0 to 5 scale).',
  parts: {
    cmar: { name: 'CMAR', unit: '%', better: 'higher', note: 'Coarse-grained Micro-Action Recognition accuracy (%, Table 2).' },
    fmar: { name: 'FMAR', unit: '%', better: 'higher', note: 'Fine-grained Micro-Action Recognition accuracy (%, Table 2).' },
    sad: { name: 'SAD', unit: '%', better: 'higher', note: 'Single-Action Discrimination accuracy (%, Table 2).' },
    mad: { name: 'MAD', unit: '%', better: 'higher', note: 'Multi-Action Discrimination accuracy (%, Table 2).' },
    mas: { name: 'MAS', unit: '%', better: 'higher', note: 'Micro-Action Sequence accuracy (%, Table 2).' },
    ppr: { name: 'PPR', unit: '%', better: 'higher', note: 'Part-level Perception Reasoning accuracy (%, Table 2).' },
  },
  stats: {
    openEndedAvg: { name: 'Open-Ended Average', unit: 'score', better: 'higher', note: 'Average open-ended MADU and MARE score (0 to 5 scale, Table 2).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t2 = findTable(html, /Table\s+2\s*:.*overall performances of 21 MLLMs on MA-Bench/i);
    const entries: LeaderboardRow[] = [];
    for (const r of t2.rows) {
      if (r.length < 16) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^Methods?$/i.test(raw) || /^(Full mark|Random|Proprietary|Open-source)/i.test(raw)) continue;
      const avg = num(r[8]);
      if (avg == null) continue;
      const metrics: Record<string, number> = {};
      const keys = ['cmar', 'fmar', 'sad', 'mad', 'mas', 'ppr'];
      for (let i = 0; i < keys.length; i++) {
        const v = num(r[i + 2]);
        if (v != null) metrics[keys[i]] = v;
      }
      const openAvg = num(r[15]);
      if (openAvg != null) metrics.openEndedAvg = openAvg;
      entries.push({ model: normModel(raw, r[1] || ''), score: avg, metrics });
    }
    return entries;
  },
};

export default board;
