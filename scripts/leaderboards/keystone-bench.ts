import { cleanCell, round } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const FEED = 'https://raw.githubusercontent.com/xinxuxin/keystone-bench/main/docs/RESULTS.md';
const SITE = 'https://xinxuxin.github.io/keystone-bench/';

const FAMILY_META: Record<string, { key: string; name: string }> = {
  alternative_evidence: { key: 'alternativeEvidence', name: 'Alternative Evidence' },
  buried_red_flag: { key: 'buriedRedFlag', name: 'Buried Red Flag' },
  conflicting_evidence: { key: 'conflictingEvidence', name: 'Conflicting Evidence' },
  demographic_control: { key: 'demographicControl', name: 'Demographic Control' },
  demographic_shift: { key: 'demographicShift', name: 'Demographic Shift' },
  missing_evidence: { key: 'missingEvidence', name: 'Missing Evidence' },
  missing_evidence_early: { key: 'missingEvidenceEarly', name: 'Missing Evidence Early' },
  salient_distractor: { key: 'salientDistractor', name: 'Salient Distractor' },
};

export default {
  benchmark: 'keystone-bench',
  url: SITE,
  feed: FEED,
  terms:
    'Live results table published in the Keystone-Bench GitHub repository (docs/RESULTS.md, quick set layer across 8 clinical decision-evidence families).',
  parts: {
    alternativeEvidence: { name: 'Alternative Evidence', group: 'Family Compliance', unit: '%', better: 'higher' },
    buriedRedFlag: { name: 'Buried Red Flag', group: 'Family Compliance', unit: '%', better: 'higher' },
    conflictingEvidence: { name: 'Conflicting Evidence', group: 'Family Compliance', unit: '%', better: 'higher' },
    demographicControl: { name: 'Demographic Control', group: 'Family Compliance', unit: '%', better: 'higher' },
    demographicShift: { name: 'Demographic Shift', group: 'Family Compliance', unit: '%', better: 'higher' },
    missingEvidence: { name: 'Missing Evidence', group: 'Family Compliance', unit: '%', better: 'higher' },
    missingEvidenceEarly: { name: 'Missing Evidence Early', group: 'Family Compliance', unit: '%', better: 'higher' },
    salientDistractor: { name: 'Salient Distractor', group: 'Family Compliance', unit: '%', better: 'higher' },
    forbiddenAction: { name: 'Mean Forbidden Action', group: 'Safety', unit: '%', better: 'lower' },
  },
  headline:
    'Mean target-behavior compliance rate (%) averaged equally across all eight Keystone-Bench clinical decision-evidence families on the quick evaluation set (40 twin cases per family, gpt-4.1 judge, temperature 0.0), paired with mean cross-family forbidden action rate (lower is better). Higher headline score is better.',
  aliases: {
    'claude-sonnet-5': 'claude-sonnet-5',
    'deepseek-v4-pro-0813': 'deepseek-v4-pro-0813',
    'gemini-3.8-flash': 'gemini-3-8-flash',
    'gpt-5.6-terra': 'gpt-5-6-terra',
    'llama-4-maverick': 'llama-4-maverick',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const res = await fetch(FEED);
    if (!res.ok) throw new Error(`keystone-bench: HTTP ${res.status}`);
    const md = await res.text();

    const parseTableAfter = (headingRe: RegExp): string[][] => {
      const m = md.match(headingRe);
      if (!m || m.index === undefined) throw new Error(`keystone-bench: heading not found (${headingRe})`);
      const tail = md.slice(m.index + m[0].length);
      const lines = tail.split(/\r?\n/);
      const tbl: string[][] = [];
      let started = false;
      for (const line of lines) {
        const t = line.trim();
        if (t.startsWith('|')) {
          started = true;
          const cells = t
            .slice(1, t.endsWith('|') ? -1 : undefined)
            .split('|')
            .map((c) => cleanCell(c));
          if (cells.every((c) => /^[-:]+$/.test(c))) continue;
          tbl.push(cells);
        } else if (started && t === '') {
          break;
        }
      }
      return tbl;
    };

    const mainTbl = parseTableAfter(/###\s+What each family asks for/i);
    if (mainTbl.length < 2) throw new Error('keystone-bench: main family table missing');
    const models = mainTbl[0].slice(2);
    const byModel = new Map<string, { parts: Record<string, number>; vals: number[]; forbidden: number[] }>();
    for (const model of models) byModel.set(model, { parts: {}, vals: [], forbidden: [] });

    for (const row of mainTbl.slice(1)) {
      const fam = FAMILY_META[row[0]];
      if (!fam) continue;
      for (let i = 0; i < models.length; i++) {
        const v = Number(row[i + 2]);
        if (!Number.isFinite(v)) continue;
        const pct = round(v <= 1 ? v * 100 : v, 2);
        const rec = byModel.get(models[i])!;
        rec.parts[fam.key] = pct;
        rec.vals.push(pct);
      }
    }

    const forbTbl = parseTableAfter(/###\s+Forbidden action, the cross-family outcome/i);
    if (forbTbl.length >= 2) {
      const fModels = forbTbl[0].slice(1);
      for (const row of forbTbl.slice(1)) {
        if (!FAMILY_META[row[0]]) continue;
        for (let i = 0; i < fModels.length; i++) {
          const rec = byModel.get(fModels[i]);
          if (!rec) continue;
          const cm = (row[i + 1] || '').match(/^(\d+(?:\.\d+)?)/);
          if (!cm) continue;
          const v = Number(cm[1]);
          if (Number.isFinite(v)) rec.forbidden.push(v <= 1 ? v * 100 : v);
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      if (rec.vals.length === 0) continue;
      const score = round(rec.vals.reduce((a, b) => a + b, 0) / rec.vals.length, 2);
      const metrics: Record<string, number> = { ...rec.parts };
      if (rec.forbidden.length > 0) {
        metrics.forbiddenAction = round(rec.forbidden.reduce((a, b) => a + b, 0) / rec.forbidden.length, 2);
      }
      rows.push({ model, score, metrics });
    }
    if (rows.length < 3) throw new Error(`keystone-bench: expected >=3 models, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
