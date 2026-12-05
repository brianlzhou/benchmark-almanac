// Embodied Olympics (Northwestern University, Stanford University, and Carnegie Mellon University): coding agents
// autonomously build, run, and revise low-level robotic control systems across 18 simulated sports (16 played in
// real time on 6 simulated embodiments). The leaderboard at embodied-olympics.embodied-first-exam.ai/leaderboard/
// prerenders Episodic Learning (data-panel="arena", Season 1, 7 agents) and Continual Learning (data-panel="medals",
// Season 1, 6 agents). Headline is Episodic Learning Bradley-Terry strength (Elo scale, 1000 = average entrant) with
// 95% confidence intervals, with Continual Learning Elo and Checkpoint Evaluation replay Elo in parts, and Episodic
// medals (Gold/Silver/Bronze) and win rate in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const SITE = 'https://embodied-olympics.embodied-first-exam.ai/';
const PAGE = `${SITE}leaderboard/`;

interface StrengthRow {
  model: string;
  elo: number;
  low?: number;
  high?: number;
  checkpointElo?: number;
}

function parseStrengthRows(panelHtml: string): StrengthRow[] {
  const out: StrengthRow[] = [];
  for (const m of panelHtml.matchAll(/<div class="mdb-row[^"]*\bsdb-row\b[^"]*"[^>]*>([\s\S]*?)<\/div>/g)) {
    const inner = m[1];
    const nameMatch = inner.match(/<strong>([\s\S]*?)<\/strong>/);
    const eloMatch = inner.match(/class="[^"]*\bsdb-elo\b[^"]*"[^>]*>\s*([\d.]+)/);
    if (!nameMatch || !eloMatch) continue;
    const model = text(nameMatch[1]);
    const elo = Number(eloMatch[1]);
    if (!model || !Number.isFinite(elo)) continue;
    const ciMatch = inner.match(/class="[^"]*\bsdb-ci\b[^"]*"[^>]*>\s*([\d.]+)\s*[–—-]\s*([\d.]+)/);
    const cpMatch = inner.match(/Checkpoint Evaluation\s+([\d.]+)/);
    out.push({
      model,
      elo,
      low: ciMatch ? Number(ciMatch[1]) : undefined,
      high: ciMatch ? Number(ciMatch[2]) : undefined,
      checkpointElo: cpMatch ? Number(cpMatch[1]) : undefined,
    });
  }
  return out;
}

function parseMedals(panelHtml: string): Map<string, { gold: number; silver: number; bronze: number; title?: string }> {
  const map = new Map<string, { gold: number; silver: number; bronze: number; title?: string }>();
  for (const m of panelHtml.matchAll(/<div class="mdb-row(?:\s+[^"]*)?"([^>]*)>([\s\S]*?)<\/div>/g)) {
    if (m[0].includes('sdb-row')) continue;
    const attrs = m[1];
    const inner = m[2];
    const nameMatch = inner.match(/<strong>([\s\S]*?)<\/strong>/);
    const nums = [...inner.matchAll(/class="mdb-n"[^>]*>\s*(\d+)/g)].map((x) => Number(x[1]));
    if (!nameMatch || nums.length < 3) continue;
    const titleMatch = attrs.match(/title="([^"]+)"/);
    map.set(text(nameMatch[1]).toLowerCase(), {
      gold: nums[0],
      silver: nums[1],
      bronze: nums[2],
      title: titleMatch ? text(titleMatch[1]) : undefined,
    });
  }
  return map;
}

function parseWinRates(panelHtml: string): Map<string, number> {
  const map = new Map<string, number>();
  const tbl = tables(panelHtml).find((t) => t[0]?.some((c) => /win\s*%/i.test(c.text)));
  if (!tbl) return map;
  const agentIdx = tbl[0].findIndex((c) => /ai agent/i.test(c.text));
  const winIdx = tbl[0].findIndex((c) => /win\s*%/i.test(c.text));
  if (agentIdx < 0 || winIdx < 0) return map;
  for (const r of tbl.slice(1)) {
    const nameMatch = r[agentIdx]?.html.match(/<strong>([\s\S]*?)<\/strong>/);
    const name = nameMatch ? text(nameMatch[1]) : r[agentIdx]?.text;
    const pctMatch = r[winIdx]?.text.match(/(\d+(?:\.\d+)?)\s*%/);
    if (name && pctMatch) map.set(name.toLowerCase(), Number(pctMatch[1]));
  }
  return map;
}

const board: Leaderboard = {
  benchmark: 'embodied-olympics',
  harnesses: 'system',
  url: PAGE,
  feed: `${PAGE} (prerendered Episodic & Continual Learning panels)`,
  terms: 'Embodied Olympics publishes its official leaderboard publicly under MIT code license with no terms restricting automated reading.',
  parts: {
    checkpointElo: { name: 'Checkpoint Evaluation replay Elo', unit: 'elo' },
    continualElo: { name: 'Continual Learning Elo', unit: 'elo' },
  },
  stats: {
    winRate: { name: 'Episodic win rate', unit: '%', better: 'higher' },
    gold: { name: 'Episodic gold medals', unit: 'count', better: 'higher' },
    silver: { name: 'Episodic silver medals', unit: 'count', better: 'higher' },
    bronze: { name: 'Episodic bronze medals', unit: 'count', better: 'higher' },
  },
  aliases: {
    'Kimi 3.1 Pro': 'kimi-k3-1-pro',
    'GLM 5.3 Flash': 'glm-5-3-flash',
  },
  async fetch() {
    const html = await fetchText(PAGE);
    const contStart = html.indexOf('data-panel="medals"');
    const arenaStart = html.indexOf('data-panel="arena"');
    if (arenaStart < 0) throw new Error('Embodied Olympics Episodic panel (data-panel="arena") not found');
    const episodicHtml = html.slice(arenaStart);
    const continualHtml = contStart >= 0 && contStart < arenaStart ? html.slice(contStart, arenaStart) : '';

    const episodic = parseStrengthRows(episodicHtml);
    if (episodic.length < 6) throw new Error(`Embodied Olympics Episodic Elo table has only ${episodic.length} rows`);
    const medals = parseMedals(episodicHtml);
    const winRates = parseWinRates(episodicHtml);
    const continualByModel = new Map(parseStrengthRows(continualHtml).map((r) => [r.model.toLowerCase(), r.elo]));

    return episodic.map((r): LeaderboardRow => {
      const key = r.model.toLowerCase();
      const med = medals.get(key);
      const [harness, setting] = med?.title ? med.title.split(/\s*[·|]\s*/).map((s) => s.trim()) : [undefined, undefined];
      const metrics: Record<string, number> = {};
      if (r.checkpointElo !== undefined && Number.isFinite(r.checkpointElo)) metrics.checkpointElo = r.checkpointElo;
      const cElo = continualByModel.get(key);
      if (cElo !== undefined) metrics.continualElo = cElo;
      const wr = winRates.get(key);
      if (wr !== undefined) metrics.winRate = wr;
      if (med) {
        metrics.gold = med.gold;
        metrics.silver = med.silver;
        metrics.bronze = med.bronze;
      }
      return {
        model: r.model,
        harness: harness || undefined,
        setting: setting || undefined,
        score: r.elo,
        low: r.low,
        high: r.high,
        metrics,
      };
    });
  },
};

export default board;
