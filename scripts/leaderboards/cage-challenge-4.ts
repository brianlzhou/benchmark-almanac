// TTCP CAGE Challenge 4 (CybORG) competition results published at AAAI 2025 (Kiely et al., pp. 28907-28913).
// Table 2 reports mean cumulative reward per episode (plus or minus SD) over 100 episodes of 500 steps
// for the top four submitted teams on standard CC4 and five perturbation variants.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://ojs.aaai.org/index.php/AAAI/article/view/35158';
const FEED = 'https://ojs.aaai.org/index.php/AAAI/article/download/35158/37313';

const TEAMS = [
  { name: 'Team UC', kind: 'Heuristic' },
  { name: 'Team Lancer', kind: 'Heuristic' },
  { name: 'Team Punch', kind: 'Heuristic' },
  { name: 'Team Cybermonic', kind: 'MARL' },
] as const;

const board: Leaderboard = {
  benchmark: 'cage-challenge-4',
  url: URL,
  feed: FEED,
  static: 'paper',
  terms: 'AAAI publishes these open-access proceedings at https://ojs.aaai.org/index.php/AAAI/article/view/35158 with PDF downloads allowed under robots.txt.',
  parts: {
    constantNetworkSize: { name: 'Constant network size', unit: 'score', better: 'higher', group: 'Variant' },
    improvedDecoyDetection: { name: 'Improved decoy detection', unit: 'score', better: 'higher', group: 'Variant' },
    increasedPhishing: { name: 'Increased phishing', unit: 'score', better: 'higher', group: 'Variant' },
    stealthyRed: { name: 'Stealthy red', unit: 'score', better: 'higher', group: 'Variant' },
    aggressiveRed: { name: 'Aggressive red', unit: 'score', better: 'higher', group: 'Variant' },
  },
  stats: {
    std: { name: 'Standard deviation', unit: 'score', note: 'Across 100 evaluation episodes of 500 steps.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pages = (await pdfText(FEED)).split('\f');
    const page = pages.find((p) => p.includes('Table 2: Scores for the highest performing CC4 agents'));
    if (!page) throw new Error('CAGE Challenge 4 AAAI Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const t of TEAMS) {
      const m = page.match(new RegExp(`^\\s*${t.name}\\s+${t.kind}\\s+(.+)$`, 'm'));
      if (!m) throw new Error(`CAGE Challenge 4 row missing for ${t.name}`);
      const pairs = [...m[1].matchAll(/([−-])(\d+)\s*±\s*(\d+)/g)].map((x) => ({
        mean: -Number(x[2]),
        std: Number(x[3]),
      }));
      if (pairs.length !== 6) throw new Error(`CAGE Challenge 4 expected 6 cells for ${t.name}, got ${pairs.length}`);
      rows.push({
        model: t.name,
        setting: t.kind,
        trials: 100,
        score: pairs[0].mean,
        metrics: {
          std: pairs[0].std,
          constantNetworkSize: pairs[1].mean,
          improvedDecoyDetection: pairs[2].mean,
          increasedPhishing: pairs[3].mean,
          stealthyRed: pairs[4].mean,
          aggressiveRed: pairs[5].mean,
        },
      });
    }
    return checked(rows, 4);
  },
};

export default board;
