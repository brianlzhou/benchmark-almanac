import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.25461';

export default {
  benchmark: 'metaphorvu-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MetaphorVU-Bench (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  harnesses: 'system',
  parts: {
    bodyLang: { name: 'Body Language', group: 'Metaphor Type' },
    atmosphereLang: { name: 'Atmosphere Language', group: 'Metaphor Type' },
    culturalSym: { name: 'Cultural Symbol', group: 'Metaphor Type' },
    naturalSym: { name: 'Naturalistic Symbol', group: 'Metaphor Type' },
    causalMontage: { name: 'Causal Montage', group: 'Metaphor Type' },
    analogMontage: { name: 'Analogical Montage', group: 'Metaphor Type' },
    surrealNarr: { name: 'Surreal Narrative', group: 'Metaphor Type' },
    performNarr: { name: 'Performative Narrative', group: 'Metaphor Type' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /MetaphorVU-Bench/i.test(x.caption),
    );
    if (!t2) throw new Error('metaphorvu-bench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (
        !raw ||
        isRefRow(raw) ||
        /^(?:Upper-bound|Close-source|Open-source|Reasoning-enhanced|Mapping Augmentation|Prompt Engineering|Few-shot Example|Δ)/i.test(
          raw,
        )
      ) {
        continue;
      }

      const avg = firstNum(r[9]);
      if (avg === undefined) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['bodyLang', 1],
        ['atmosphereLang', 2],
        ['culturalSym', 3],
        ['naturalSym', 4],
        ['causalMontage', 5],
        ['analogMontage', 6],
        ['surrealNarr', 7],
        ['performNarr', 8],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }

      const mb = raw.match(/^MetaphorBoost\s*\(([^)]+)\)/i);
      if (mb) {
        rows.push({
          model: guardSnapshot(mb[1].trim()),
          harness: 'MetaphorBoost',
          score: round(avg, 2),
          metrics,
        });
        continue;
      }

      rows.push({
        model: guardSnapshot(raw),
        score: round(avg, 2),
        metrics,
      });
    }

    if (rows.length < 18) throw new Error(`metaphorvu-bench: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
