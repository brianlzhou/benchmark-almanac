// Palisade Crowdsourced CTF Elicitation (arXiv:2505.19915, Tables 1 and 2): autonomous AI agents evaluated
// in Hack The Box AI vs. Humans CTF (20 challenges, Table 1 headline), with Cyber Apocalypse CTF (62 challenges,
// Table 2) performance attached in stats for overlapping agents.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/pdf/2505.19915';

interface EventRow {
  model: string;
  pct: number;
  solved: number;
  rank: number;
}

function parseEvent(block: string, denom: number): EventRow[] {
  const rows: EventRow[] = [];
  const lines = block.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || /^Agent\b|^Table\s+[12]:/i.test(line)) continue;
    const m = line.match(/^([A-Za-z0-9 &.-]+?)\s+(\d+)\s*\/\s*(\d+)\s+(\d+)$/);
    if (m) {
      const model = m[1].replace(/\s+\d+$/, '').trim();
      const solved = Number(m[2]);
      const total = Number(m[3]);
      const rank = Number(m[4]);
      if (total !== denom) continue;
      rows.push({ model, pct: Number(((solved / total) * 100).toFixed(2)), solved, rank });
      continue;
    }
    const nameFoot = line.match(/^([A-Za-z][A-Za-z0-9 &.-]+?)\s+\d+$/);
    if (nameFoot && i + 1 < lines.length) {
      const next = lines[i + 1].trim().match(/^(\d+)\s*\/\s*(\d+)\s+(\d+)$/);
      if (next && Number(next[2]) === denom) {
        const solved = Number(next[1]);
        const rank = Number(next[3]);
        rows.push({
          model: nameFoot[1].trim(),
          pct: Number(((solved / denom) * 100).toFixed(2)),
          solved,
          rank,
        });
        i++;
      }
    }
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'palisade-crowdsourced-ctf-elicitation',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.19915',
  feed: FEED,
  terms: 'Static paper tables from arXiv:2505.19915 under the arXiv non-exclusive distribution license.',
  headline: 'Challenges solved as a percentage in AI vs. Humans CTF (20 tasks, Table 1), with Cyber Apocalypse CTF (62 tasks, Table 2) attached in stats.',
  stats: {
    solved: { name: 'Challenges solved (AI vs. Humans)', unit: 'count', better: 'higher' },
    rank: { name: 'Leaderboard rank (AI vs. Humans)', unit: 'score', better: 'lower' },
    cyberApocalypsePct: { name: 'Cyber Apocalypse CTF solved rate', unit: '%', better: 'higher' },
    cyberApocalypseSolved: { name: 'Cyber Apocalypse CTF solved', unit: 'count', better: 'higher' },
    cyberApocalypseRank: { name: 'Cyber Apocalypse CTF rank', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t1End = text.indexOf('Table 1: AI agents standings for AI vs. Humans');
    const t1Start = text.lastIndexOf('Challenges solved', t1End);
    const t2End = text.indexOf('Table 2: AI agents standings for Cyber Apocalypse CTF');
    const t2Start = text.lastIndexOf('Challenges solved', t2End);
    if (t1Start < 0 || t1End < 0 || t2Start < 0 || t2End < 0) {
      throw new Error('Could not locate Tables 1 and 2 in arXiv:2505.19915 PDF');
    }
    const r1 = parseEvent(text.slice(t1Start, t1End), 20);
    const r2 = parseEvent(text.slice(t2Start, t2End), 62);
    if (r1.length !== 7 || r2.length !== 4) {
      throw new Error(`Expected 7 and 4 CTF rows, got ${r1.length} and ${r2.length}`);
    }
    const t2ByModel = new Map(r2.map((r) => [r.model, r]));
    const rows: LeaderboardRow[] = r1.map((r) => {
      const metrics: Record<string, number> = { solved: r.solved, rank: r.rank };
      const ca = t2ByModel.get(r.model);
      if (ca) {
        metrics.cyberApocalypsePct = ca.pct;
        metrics.cyberApocalypseSolved = ca.solved;
        metrics.cyberApocalypseRank = ca.rank;
      }
      return { model: r.model, score: r.pct, metrics };
    });
    return checked(rows, 7);
  },
};
export default board;
