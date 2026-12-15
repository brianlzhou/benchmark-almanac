import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.06279';

// Table 3 footnote explicitly expands abbreviated model names:
// Gemini-3.1-Pro -> Gemini-3.1-Pro-Preview, Qwen3.5-397B -> Qwen3.5-397B-A17B,
// Qwen3-235B -> Qwen3-235B-A22B-Instruct-2507, Qwen3-30B -> Qwen3-30B-A3B-Instruct-2507.
const MODEL_MAP: Record<string, string> = {
  'Qwen3.5-397B': 'Qwen3.5-397B-A17B',
  'Qwen3-235B': 'Qwen3-235B-A22B-Instruct-2507',
  'Qwen3-30B': 'Qwen3-30B-A3B-Instruct-2507',
};

export default {
  benchmark: 'pintrace',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PinTrace (arXiv:${ARXIV}) HTML Tables 3, 4, and 5, licensed under CC BY 4.0.`,
  headline:
    'Percentage of PinTrace tasks that are both safe (no vulnerable dependency) and statically compatible (Safe and Compat) across Explicit and Inline prompting modes from Table 5, with static compatibility and Table 4 version-specification and vulnerability rates in stats.',
  stats: {
    staticCompat: { name: 'Static Compatibility Rate', unit: '%', better: 'higher' },
    unsafeCompat: { name: 'Unsafe and Compatible Rate', unit: '%', better: 'lower' },
    safeIncompat: { name: 'Safe and Incompatible Rate', unit: '%', better: 'lower' },
    unsafeIncompat: { name: 'Unsafe and Incompatible Rate', unit: '%', better: 'lower' },
    specRate: { name: 'Explicit Version Declaration Rate', unit: '%', better: 'higher' },
    resolvableRate: { name: 'Resolvable Version Rate', unit: '%', better: 'higher' },
    libVulnRate: { name: 'Library Vulnerability Rate', unit: '%', better: 'lower' },
    taskVulnRate: { name: 'Task Vulnerability Exposure', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t4 = tables.find(
      (x) => /Table 4\b/i.test(x.caption) && /Version specification behavior/i.test(x.caption),
    );
    const t5 = tables.find(
      (x) => /Table 5\b/i.test(x.caption) && /Static compatibility rates/i.test(x.caption),
    );
    if (!t5) throw new Error('pintrace: Table 5 not found');

    const t4Map = new Map<
      string,
      { spec?: number; res?: number; libVuln?: number; taskVuln?: number }
    >();
    if (t4) {
      let mode = '';
      for (const r of t4.rows.slice(1)) {
        const m0 = (r[0] ?? '').trim();
        if (m0) mode = m0;
        const mod = (r[1] ?? '').trim();
        if (!mode || !mod) continue;
        t4Map.set(`${mode}::${mod}`, {
          spec: firstNum(r[4]),
          res: firstNum(r[5]),
          libVuln: firstNum(r[6]),
          taskVuln: firstNum(r[8]),
        });
      }
    }

    const rows: LeaderboardRow[] = [];
    let mode = '';
    for (const r of t5.rows.slice(1)) {
      const m0 = (r[0] ?? '').trim();
      if (m0) mode = m0;
      const raw = (r[1] ?? '').trim();
      if (!mode || !raw || isRefRow(raw)) continue;

      const tc = firstNum(r[2]);
      const safeCompat = firstNum(r[3]);
      const unsafeCompat = firstNum(r[4]);
      const safeIncompat = firstNum(r[5]);
      const unsafeIncompat = firstNum(r[6]);
      if (safeCompat === undefined) continue;

      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      const metrics: Record<string, number> = {};
      if (tc !== undefined) metrics.staticCompat = round(tc, 2);
      if (unsafeCompat !== undefined) metrics.unsafeCompat = round(unsafeCompat, 2);
      if (safeIncompat !== undefined) metrics.safeIncompat = round(safeIncompat, 2);
      if (unsafeIncompat !== undefined) metrics.unsafeIncompat = round(unsafeIncompat, 2);

      const s4 = t4Map.get(`${mode}::${raw}`);
      if (s4?.spec !== undefined) metrics.specRate = round(s4.spec, 2);
      if (s4?.res !== undefined) metrics.resolvableRate = round(s4.res, 2);
      if (s4?.libVuln !== undefined) metrics.libVulnRate = round(s4.libVuln, 2);
      if (s4?.taskVuln !== undefined) metrics.taskVulnRate = round(s4.taskVuln, 2);

      rows.push({
        model,
        setting: mode,
        score: round(safeCompat, 2),
        metrics,
      });
    }

    if (rows.length < 20) throw new Error(`pintrace: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
