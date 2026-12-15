import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const AGENT_MAP: Record<string, { model: string; harness: string; t2Key: string }> = {
  ga: { model: 'Claude Opus 4.6', harness: 'GenericAgent', t2Key: 'ga' },
  'claude code': { model: 'Claude Opus 4.6', harness: 'Claude Code', t2Key: 'cc' },
  codex: { model: 'GPT-5.5', harness: 'Codex', t2Key: 'codex' },
  openclaw: { model: 'Claude Opus 4.6', harness: 'OpenClaw', t2Key: 'oc' },
  hermes: { model: 'Claude Opus 4.6', harness: 'Hermes', t2Key: 'hermes' },
};

const board: Leaderboard = {
  benchmark: 'sea-eval-2026',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.08988',
  feed: 'https://arxiv.org/html/2604.08988',
  harnesses: 'system',
  terms: 'Tables 2 and 4 from the SEA-Eval paper (arXiv:2604.08988, CC BY 4.0).',
  headline: 'Comprehensive self-evolution capability score (Median-AVG, scaled to %) across success rate, token efficiency, evolution, convergence, transfer, stability, and retention.',
  stats: {
    meanAvg: { name: 'Comprehensive Capability (Mean-AVG)', unit: '%', better: 'higher' },
    easyCorrelatedSr: { name: 'Easy-Correlated Success Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.08988');
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table\s+2\b/i.test(x.caption) && /Mean token consumption/i.test(x.caption));
    const t4 = tables.find((x) => /Table\s+4\b/i.test(x.caption) && /Comprehensive capability scores/i.test(x.caption));
    if (!t4) throw new Error('SEA-Eval Table 4 not found');

    const srMap = new Map<string, number>();
    if (t2) {
      for (const r of t2.rows.slice(1)) {
        const a = r[0]?.trim().toLowerCase() ?? '';
        const sr = firstNum(r[6]);
        if (a && sr !== undefined) srMap.set(a, sr);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(1)) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const mapped = AGENT_MAP[name.toLowerCase()];
      if (!mapped) continue;
      const med = firstNum(r[1]);
      const mean = firstNum(r[2]);
      if (med === undefined) continue;
      const sr = srMap.get(mapped.t2Key);
      rows.push({
        model: mapped.model,
        harness: mapped.harness,
        score: round(med * 100, 1),
        metrics: {
          ...(mean !== undefined ? { meanAvg: round(mean * 100, 1) } : {}),
          ...(sr !== undefined ? { easyCorrelatedSr: sr } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
