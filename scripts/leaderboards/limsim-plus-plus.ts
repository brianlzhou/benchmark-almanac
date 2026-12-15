// LimSim++ (arXiv:2402.01246, Shanghai AI Laboratory / PJLab-ADG, IEEE IV 2024): closed-loop
// autonomous driving benchmark for multimodal LLMs (10 runs per scenario). Table II compares zero-shot
// driving across GPT-3.5, GPT-4 and GPT-4V; Table III compares GPT-3.5 without and with memory.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2402.01246';

function getFigTable(html: string, id: string): string[][] {
  const parts = html.split(`id="${id}"`);
  if (parts.length !== 2) throw new Error(`LimSim++ figure ${id} not found`);
  const ts = paperTables(parts[1].split('</figure>')[0]);
  if (!ts.length) throw new Error(`LimSim++ table missing in ${id}`);
  return grid(ts[0]);
}

function pm(raw: string): { mean: number; std: number } {
  const m = raw.replace(/\s+/g, '').match(/^(\d+(?:\.\d+)?)(?:\\pm|±)(\d+(?:\.\d+)?)$/);
  if (!m) throw new Error(`LimSim++ unexpected mean+-std cell: ${raw}`);
  return { mean: Number(m[1]), std: Number(m[2]) };
}

function pct(raw: string): number {
  const m = raw.trim().match(/^(\d+(?:\.\d+)?)%$/);
  if (!m) throw new Error(`LimSim++ unexpected percentage: ${raw}`);
  return Number(m[1]);
}

const board: Leaderboard = {
  benchmark: 'limsim-plus-plus',
  url: `${FEED}#S4.T2`,
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  stats: {
    routeCompletion: { name: 'Route completion', unit: '%', better: 'higher' },
    successRate: { name: 'Success rate', unit: '%', better: 'higher' },
    latency: { name: 'Average decision time', unit: 'seconds', better: 'lower' },
    std: { name: 'Driving score SD', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const t2 = getFigTable(html, 'S4.T2');
    const t3 = getFigTable(html, 'S4.T3');
    if (t2.length !== 5 || t2[0].slice(1).join('|') !== 'GPT-3.5|GPT-4|GPT-4V') {
      throw new Error(`LimSim++ Table II header changed: ${t2[0]?.join('|')}`);
    }
    if (t3.length !== 5 || t3[0].slice(1).join('|') !== 'Without memory|With memory') {
      throw new Error(`LimSim++ Table III header changed: ${t3[0]?.join('|')}`);
    }
    // Cross-check that Table III "Without memory" matches Table II GPT-3.5 baseline.
    for (let r = 1; r <= 4; r++) {
      if (t2[r][1].replace(/\s+/g, '') !== t3[r][1].replace(/\s+/g, '')) {
        throw new Error(`LimSim++ GPT-3.5 baseline mismatch between Table II and III at row ${r}`);
      }
    }

    const colNames = [
      'GPT-3.5 (snapshot unspecified)',
      'GPT-4 (snapshot unspecified)',
      'GPT-4V',
    ];
    const rows: LeaderboardRow[] = colNames.map((model, i) => {
      const c = i + 1;
      const rc = pm(t2[1][c]);
      const ds = pm(t2[2][c]);
      const dt = pm(t2[3][c]);
      const sr = pct(t2[4][c]);
      return {
        model,
        setting: 'Zero-shot',
        trials: 10,
        score: ds.mean,
        metrics: { routeCompletion: rc.mean, successRate: sr, latency: dt.mean, std: ds.std },
      };
    });
    const memRc = pm(t3[1][2]);
    const memDs = pm(t3[2][2]);
    const memDt = pm(t3[3][2]);
    const memSr = pct(t3[4][2]);
    rows.push({
      model: 'GPT-3.5 (snapshot unspecified)',
      setting: 'With memory (3-shot)',
      trials: 10,
      score: memDs.mean,
      metrics: { routeCompletion: memRc.mean, successRate: memSr, latency: memDt.mean, std: memDs.std },
    });
    return checked(rows, 4);
  },
};

export default board;
