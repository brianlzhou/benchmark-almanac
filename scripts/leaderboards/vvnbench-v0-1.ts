// VVNBench v0.1 (Novee Security): validating 69 real penetration-test findings across 3 runs.
// Reads the public HTML results table on novee.security (robots.txt allows /).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://novee.security/blog/vvnbench-ai-vulnerability-validation-benchmark/';

const board: Leaderboard = {
  benchmark: 'vvnbench-v0-1',
  url: URL,
  feed: URL,
  terms: 'Novee Security publishes the VVNBench v0.1 benchmark report publicly and robots.txt allows /.',
  static: 'paper',
  costPer: 'task',
  stats: {
    vulnsConfirmed: { name: 'Real vulns confirmed', unit: '%', better: 'higher', note: 'Share of real penetration-test vulnerabilities confirmed.' },
    fpRejected: { name: 'False positives rejected', unit: '%', better: 'higher', note: 'Share of false-positive findings rejected.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbl = tables(html).find(
      (t) => t[0]?.some((c) => /Real vulns confirmed/i.test(c.text)) && t[0]?.some((c) => /False positives rejected/i.test(c.text)),
    );
    if (!tbl) throw new Error('VVNBench results table not found');
    const head = tbl[0].map((c) => c.text);
    const iModel = head.findIndex((h) => /^Model$/i.test(h));
    const iScore = head.findIndex((h) => /^Score$/i.test(h));
    const iReal = head.findIndex((h) => /Real vulns confirmed/i.test(h));
    const iFp = head.findIndex((h) => /False positives rejected/i.test(h));
    const iCost = head.findIndex((h) => /Cost/i.test(h));
    if (iModel < 0 || iScore < 0) throw new Error('VVNBench table missing Model or Score column');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      let model = r[iModel]?.text.trim() ?? '';
      const scoreCell = r[iScore]?.text ?? '';
      const score = num(scoreCell);
      if (!model || score === undefined) continue;
      let setting: string | undefined;
      const eff = model.match(/\s+\((xhigh|high|medium|low|max)\)$/i);
      if (eff) {
        setting = eff[1].toLowerCase();
        model = model.slice(0, eff.index).trim();
      }
      const rng = scoreCell.match(/\(([0-9.]+)\s*[–-]\s*([0-9.]+)\)/);
      const low = rng ? Number(rng[1]) : undefined;
      const high = rng ? Number(rng[2]) : undefined;
      const metrics: Record<string, number> = {};
      const real = iReal >= 0 ? num(r[iReal]?.text) : undefined;
      const fp = iFp >= 0 ? num(r[iFp]?.text) : undefined;
      if (real !== undefined) metrics.vulnsConfirmed = real;
      if (fp !== undefined) metrics.fpRejected = fp;
      const cost = iCost >= 0 ? num(r[iCost]?.text) : undefined;
      rows.push({
        model,
        score,
        trials: 3,
        ...(setting ? { setting } : {}),
        ...(low !== undefined && high !== undefined && low <= high ? { low, high } : {}),
        ...(cost !== undefined && cost >= 0 ? { cost } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`VVNBench returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
