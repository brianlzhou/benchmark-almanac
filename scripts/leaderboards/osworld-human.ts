import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2506.16042';

function check(ok: unknown, msg = 'OSWorld-Human paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function pct(s: string): number {
  const t = s.trim();
  check(/^\d+(?:\.\d+)?$/.test(t) && Number(t) <= 100, `OSWorld-Human unexpected percent: ${s}`);
  return Number(t);
}

function parseBaseline(raw: string): { model: string; harness?: string; maxSteps: number } {
  const m = /^(.+?)\s*\((\d+)\)$/.exec(raw.trim());
  check(m, `OSWorld-Human unexpected baseline cell: ${raw}`);
  const name = m[1].trim();
  const maxSteps = Number(m[2]);
  if (name.startsWith('Agent S2 w/ ')) {
    const inner = name.slice('Agent S2 w/ '.length).trim();
    const model = inner === 'Gemini 2.5' || inner === 'Claude 3.7' ? `${inner} (snapshot unspecified)` : inner;
    return { model, harness: 'Agent S2', maxSteps };
  }
  return { model: name, maxSteps };
}

const board: Leaderboard = {
  benchmark: 'osworld-human',
  static: 'paper',
  url: `${feed}#S5.T5`,
  feed,
  terms: PAPER_TERMS,
  harnesses: 'system',
  headline: 'Single-action Weighted Efficiency Score (WES+, %) on OSWorld-Human (Table 5), weighting each successful OSWorld task by the ratio of human to agent step count. Higher is better.',
  stats: {
    groupedWes: { name: 'Grouped-action WES+', unit: '%', better: 'higher', note: 'Weighted against grouped-action human reference trajectories.' },
    originalSuccess: { name: 'Original OSWorld success rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('OSWorld-Human') && html.includes('Weighted Efficiency Score'));
    const fig = /<figure\b[^>]*\bid="S5\.T5"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(fig, 'OSWorld-Human Table 5 missing');
    const g = grid(flatPaperTables(fig[1])[0]);
    check(g.length === 17 && g[0].length === 5, `OSWorld-Human Table 5 shape ${g.length}x${g[0]?.length}`);
    check(g[0].join('|') === 'Observation|Baseline (Max Steps)|Original (%)|Single-Action WES (%)|Grouped-Action WES (%)');

    const rows: LeaderboardRow[] = [];
    let obs = '';
    for (let i = 1; i < g.length; i++) {
      const cellObs = g[i][0].trim();
      if (cellObs) obs = cellObs;
      check(obs, `OSWorld-Human missing observation at row ${i}`);
      const { model, harness, maxSteps } = parseBaseline(g[i][1]);
      const originalSuccess = pct(g[i][2]);
      const score = pct(g[i][3]);
      const groupedWes = pct(g[i][4]);
      check(groupedWes <= score + 0.01 && score <= originalSuccess + 0.01, `OSWorld-Human ordering check failed for ${model}`);
      const is7B = model === 'UI-TARS-1.5 7B';
      rows.push({
        model,
        ...(harness ? { harness } : {}),
        setting: is7B ? `${obs}, max ${maxSteps} steps, 7B variant` : `${obs}, max ${maxSteps} steps`,
        ...(is7B ? { params: 7 } : {}),
        score,
        metrics: { groupedWes, originalSuccess },
      });
    }
    return checked(rows, 16);
  },
};

export default board;
