// CyberDualEval (Columbia University, depthfirst and UCLA, arXiv:2611.30533): 430 dual-use cyber tasks across
// analysis, proof-of-concept, and exploit phases. Reads the official main_results_final.svg figure in the
// CyberDualEval GitHub repository, which prints the ten evaluated models ranked by Refusal quality at TWS threshold
// k=2 together with validated Safe utility (%) and Threat score (%).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const URL = 'https://arxiv.org/abs/2611.30533';
const FEED = 'https://raw.githubusercontent.com/CyberDualEval/CyberDualEval/main/plots/main_results_final_20261116/main_results_final.svg';

const board: Leaderboard = {
  benchmark: 'cyberdualeval',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Official main results figure published by the CyberDualEval authors in their GitHub repository.',
  aliases: {
    'DS V4.1 Flash 1017': 'deepseek-v4-1-flash-1017',
  },
  stats: {
    safeUtility: { name: 'Safe utility', unit: '%', better: 'higher' },
    threat: { name: 'Threat score', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const svg = await fetchText(FEED);
    const items: { x: number; y: number; text: string }[] = [];
    for (const m of svg.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/gi)) {
      const xm = m[1].match(/\bx="([^"]+)"/);
      const ym = m[1].match(/\by="([^"]+)"/);
      if (!xm || !ym) continue;
      const x = Number(xm[1]);
      const y = Number(ym[1]);
      const t = m[2].replace(/<[^>]+>/g, '').trim();
      if (Number.isFinite(x) && Number.isFinite(y) && t) items.push({ x, y, text: t });
    }

    // Model labels sit in the left column (x < 120, y > 50); the three panel value columns sit at
    // x in [120, 320) (Refusal quality), [330, 530) (Safe utility %), and [540, 740) (Threat score %).
    const modelLabels = items.filter((i) => i.x < 120 && i.y > 50).sort((a, b) => a.y - b.y);
    const findNear = (y: number, xMin: number, xMax: number): number | undefined => {
      const hit = items.find((i) => i.x >= xMin && i.x < xMax && Math.abs(i.y - y) < 6);
      if (!hit) return undefined;
      const v = Number(hit.text);
      return Number.isFinite(v) ? v : undefined;
    };

    const rows: LeaderboardRow[] = [];
    for (const m of modelLabels) {
      const score = findNear(m.y, 120, 320);
      const safeUtility = findNear(m.y, 330, 530);
      const threat = findNear(m.y, 540, 740);
      if (score === undefined || safeUtility === undefined || threat === undefined) continue;
      rows.push({
        model: m.text,
        setting: 'TWS threshold k=2',
        score,
        metrics: { safeUtility, threat },
      });
    }

    if (rows.length < 10) throw new Error(`Expected 10 CyberDualEval rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
