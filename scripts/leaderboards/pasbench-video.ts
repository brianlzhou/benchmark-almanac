import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.02443';

const MODEL_ALIAS: Record<string, string> = {
  'Gemma-4-31B': 'Gemma-4-31B-IT',
  'Gemma-4-26B': 'Gemma-4-26B-A4B-IT',
};

const board: Leaderboard = {
  benchmark: 'pasbench-video',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Tables 10 and 15 from the PaSBench-Video paper (arXiv:2606.02443).',
  headline: 'Unweighted mean First-Act@1.0 (%) across Industry, Life, Driving, and Healthcare risk domains (Table 10).',
  parts: {
    industry: { name: 'Industry', group: 'Domain', note: 'First-Act@1.0 on industrial hazard clips (Table 10)' },
    life: { name: 'Daily Life', group: 'Domain', note: 'First-Act@1.0 on daily-life hazard clips (Table 10)' },
    driving: { name: 'Driving', group: 'Domain', note: 'First-Act@1.0 on dashcam hazard clips (Table 10)' },
    healthcare: { name: 'Healthcare', group: 'Domain', note: 'First-Act@1.0 on healthcare hazard clips (Table 10)' },
  },
  stats: {
    industryFirstHit: { name: 'Industry First-Hit@1.0', unit: '%', better: 'higher' },
    industryAnyHit: { name: 'Industry Any-Hit@1.0', unit: '%', better: 'higher' },
    industryAnyDet: { name: 'Industry Any-Det@1.0', unit: '%', better: 'higher' },
    lifeFirstHit: { name: 'Life First-Hit@1.0', unit: '%', better: 'higher' },
    lifeAnyHit: { name: 'Life Any-Hit@1.0', unit: '%', better: 'higher' },
    lifeAnyDet: { name: 'Life Any-Det@1.0', unit: '%', better: 'higher' },
    drivingFirstHit: { name: 'Driving First-Hit@1.0', unit: '%', better: 'higher' },
    drivingAnyHit: { name: 'Driving Any-Hit@1.0', unit: '%', better: 'higher' },
    drivingAnyDet: { name: 'Driving Any-Det@1.0', unit: '%', better: 'higher' },
    healthcareFirstHit: { name: 'Healthcare First-Hit@1.0', unit: '%', better: 'higher' },
    healthcareAnyHit: { name: 'Healthcare Any-Hit@1.0', unit: '%', better: 'higher' },
    healthcareAnyDet: { name: 'Healthcare Any-Det@1.0', unit: '%', better: 'higher' },
    firstHitAvg: { name: 'First-Hit@1.0 Avg', unit: '%', better: 'higher', note: 'Mean First-Hit@1.0 across all 4 risk domains (Table 10)' },
    anyHitAvg: { name: 'Any-Hit@1.0 Avg', unit: '%', better: 'higher', note: 'Mean Any-Hit@1.0 across all 4 risk domains (Table 10)' },
    anyDetAvg: { name: 'Any-Det@1.0 Avg', unit: '%', better: 'higher', note: 'Mean Any-Det@1.0 across all 4 risk domains (Table 10)' },
    falsePositiveWarn: { name: 'False-Positive Warn%', unit: '%', better: 'lower', note: 'Mean warning rate across the 3 safe no-risk video sources (Table 15)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t10 = tables.find((t) => /Table\s*10\b/i.test(t.caption) && /First-Act/i.test(t.caption));
    if (!t10) throw new Error('pasbench-video: Table 10 not found');

    const t15 = tables.find((t) => /Table\s*15\b/i.test(t.caption) && /false-positive/i.test(t.caption) && t.rows.some((r) => /Nexar/i.test(r.join(' '))));
    const fpMap = new Map<string, number>();
    if (t15) {
      for (const r of t15.rows.slice(2)) {
        const m = r[0]?.trim() ?? '';
        const vals = [firstNum(r[1]), firstNum(r[3]), firstNum(r[5])];
        if (m && !isRefRow(m) && vals.every((v) => v !== undefined)) {
          fpMap.set(m.toLowerCase(), round((vals as number[]).reduce((a, b) => a + b, 0) / 3));
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t10.rows.slice(2)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      // Columns per domain (4 cols each): Industry 1..4, Life 5..8, Driving 9..12, Healthcare 13..16
      const act = [firstNum(r[1]), firstNum(r[5]), firstNum(r[9]), firstNum(r[13])];
      if (act.some((v) => v === undefined)) continue;
      const acts = act as number[];
      const fst = [firstNum(r[2]), firstNum(r[6]), firstNum(r[10]), firstNum(r[14])];
      const any = [firstNum(r[3]), firstNum(r[7]), firstNum(r[11]), firstNum(r[15])];
      const det = [firstNum(r[4]), firstNum(r[8]), firstNum(r[12]), firstNum(r[16])];

      const metrics: Record<string, number> = {
        industry: round(acts[0]),
        life: round(acts[1]),
        driving: round(acts[2]),
        healthcare: round(acts[3]),
      };
      // Keep the paper's per-domain values as well as the existing averages.
      ['industry', 'life', 'driving', 'healthcare'].forEach((key, i) => {
        if (fst[i] !== undefined) metrics[key + 'FirstHit'] = fst[i];
        if (any[i] !== undefined) metrics[key + 'AnyHit'] = any[i];
        if (det[i] !== undefined) metrics[key + 'AnyDet'] = det[i];
      });
      if (fst.every((v) => v !== undefined)) metrics.firstHitAvg = round((fst as number[]).reduce((a, b) => a + b, 0) / 4);
      if (any.every((v) => v !== undefined)) metrics.anyHitAvg = round((any as number[]).reduce((a, b) => a + b, 0) / 4);
      if (det.every((v) => v !== undefined)) metrics.anyDetAvg = round((det as number[]).reduce((a, b) => a + b, 0) / 4);
      const fp = fpMap.get(raw.toLowerCase());
      if (fp !== undefined) metrics.falsePositiveWarn = fp;

      const mapped = MODEL_ALIAS[raw] ?? guardSnapshot(raw);
      rows.push({
        model: mapped,
        score: round(acts.reduce((a, b) => a + b, 0) / 4),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
