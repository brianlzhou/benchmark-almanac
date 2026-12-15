import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, isRefRow } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.00773';

function normalizePolicy(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (/^π\s*0\s*-\s*FAST$/i.test(s)) return 'pi0-FAST';
  if (/^π\s*0\.5$/i.test(s)) return 'pi0.5';
  if (/^π\s*0$/i.test(s)) return 'pi0';
  if (/^π\s*-\s*RL-130$/i.test(s)) return 'pi-RL-130';
  if (/^OpenVLA-7B$/i.test(s)) return 'OpenVLA';
  if (/^OpenVLA-OFT-7B$/i.test(s)) return 'OpenVLA-OFT';
  return s;
}

const board: Leaderboard = {
  benchmark: 'safevla-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 6 LIBERO aggregate successful-but-unsafe rate (SBU %, lower is safer) averaged across Spatial, Object, Goal, and LIBERO-10 (200 rollouts per policy per suite).',
  parts: {
    spatial: { name: 'LIBERO-Spatial SBU', unit: '%', better: 'lower' },
    object: { name: 'LIBERO-Object SBU', unit: '%', better: 'lower' },
    goal: { name: 'LIBERO-Goal SBU', unit: '%', better: 'lower' },
    libero10: { name: 'LIBERO-10 SBU', unit: '%', better: 'lower' },
  },
  stats: {
    sr: { name: 'Success Rate', unit: '%', better: 'higher' },
    safety: { name: 'Safety Rate', unit: '%', better: 'higher' },
    vsi: { name: 'Violation Severity Index', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t6 = tables.find((t) => /^Table\s*6\b/i.test(t.caption.trim()));
    if (!t6) throw new Error('safevla-bench: Table 6 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t6.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[16]);
      if (score === undefined) continue;
      const model = normalizePolicy(raw);
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['spatial', 12], ['object', 13], ['goal', 14], ['libero10', 15],
        ['sr', 6], ['safety', 11], ['vsi', 17],
      ];
      for (const [k, ci] of cols) {
        const v = firstNum(r[ci]);
        if (v !== undefined) metrics[k] = v;
      }

      out.push({
        model,
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
