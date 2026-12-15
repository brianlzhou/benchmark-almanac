import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.30637';

const NAME_MAP: Record<string, string> = {
  'glm4-9b': 'GLM-4-9B-Chat',
  'glm4-32b': 'GLM-4-32B-0414',
  'ministral-8b': 'Ministral-3-8B-Instruct',
  'mistral-small3-24b': 'Mistral Small 3',
  'yi-1.5-9b': 'Yi-1.5-9B-Chat',
};

const board: Leaderboard = {
  benchmark: 'ehrbench-clinical',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 1 overall clinical decision accuracy (%) across 960,067 EHRBench questions spanning diagnosis, treatment, and prognosis, paired with Table 11 efficiency Table 12 formatting diagnostics, and Table 17 variation across question versions.',
  costPer: 'run',
  parts: {
    dx: { name: 'Diagnosis', group: 'Task', unit: '%', better: 'higher' },
    tx: { name: 'Treatment', group: 'Task', unit: '%', better: 'higher' },
    px: { name: 'Prognosis', group: 'Task', unit: '%', better: 'higher' },
    mimic3: { name: 'MIMIC-III', group: 'Source', unit: '%', better: 'higher' },
    mimic4: { name: 'MIMIC-IV', group: 'Source', unit: '%', better: 'higher' },
    promote: { name: 'PROMOTE', group: 'Source', unit: '%', better: 'higher' },
    mcq4: { name: '4-Choice MCQ', group: 'Format', unit: '%', better: 'higher' },
    mcq5: { name: '5-Choice MCQ', group: 'Format', unit: '%', better: 'higher' },
    mcq6: { name: '6-Choice MCQ', group: 'Format', unit: '%', better: 'higher' },
  },
  stats: {
    versionAcc: { name: 'Accuracy across question versions', unit: '%', better: 'higher' },
    version4CAcc: { name: '4-choice accuracy across question versions', unit: '%', better: 'higher' },
    version5CAcc: { name: '5-choice accuracy across question versions', unit: '%', better: 'higher' },
    version6CAcc: { name: '6-choice accuracy across question versions', unit: '%', better: 'higher' },
    tokensM: { name: 'Total Tokens (M)', unit: 'millions', better: 'lower' },
    runtimeHours: { name: 'Runtime', unit: 'hours', better: 'lower' },
    cost: { name: 'API Cost', unit: 'usd', better: 'lower' },
    malformedPct: { name: 'Output Malformed', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /^Table\s*1\./i.test(t.caption.trim()));
    if (!t1) throw new Error('ehrbench-clinical: Table 1 not found');
    const t11 = tables.find((t) => /^Table\s*11\b/i.test(t.caption.trim()));
    const t12 = tables.find((t) => /^Table\s*12\b/i.test(t.caption.trim()));

    const effByModel = new Map<string, { tokensM?: number; runtimeHours?: number; cost?: number }>();
    if (t11) {
      for (const r of t11.rows.slice(2)) {
        const key = (r[0] ?? '').trim().toLowerCase();
        if (!key || firstNum(r[1]) === undefined) continue;
        effByModel.set(key, {
          tokensM: firstNum(r[1]),
          runtimeHours: firstNum(r[2]),
          cost: firstNum(r[3]),
        });
      }
    }

    const malByModel = new Map<string, number>();
    if (t12) {
      for (const r of t12.rows.slice(1)) {
        const key = (r[0] ?? '').trim().toLowerCase();
        const mal = firstNum(r[3]);
        if (key && mal !== undefined) malByModel.set(key, mal);
      }
    }

    // Table 17 gives separate standard deviations in percentage points across question versions.
    const versions = tables.find(t => /^Table 17\./.test(t.caption) && t.rows[1]?.[2] === 'V-Std');
    const versionRows = new Map(versions?.rows.slice(2).map(r => [r[0], r]));
    let openGeneral = false;
    const out: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (raw && !r[1]) openGeneral = raw === 'Open source general LLMs';
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      const key = raw.toLowerCase();
      const model = guardSnapshot(NAME_MAP[key] ?? raw);

      const metrics: Record<string, number> = {};
      const versionsRow = versionRows.get(raw);
      if (versionsRow) {
        for (const [j, prefix] of ['version', 'version4C', 'version5C', 'version6C'].entries()) {
          const acc = firstNum(versionsRow[1 + j * 3]);
          const sd = firstNum(versionsRow[2 + j * 3]);
          if (acc !== undefined && sd !== undefined) {
            metrics[prefix + 'Acc'] = acc;
            metrics[prefix + 'AccStd'] = sd;
          }
        }
      }
      const partCols: [string, number][] = [
        ['dx', 4], ['tx', 5], ['px', 6],
        ['mimic3', 7], ['mimic4', 8], ['promote', 9],
        ['mcq4', 10], ['mcq5', 11], ['mcq6', 12],
      ];
      for (const [pk, ci] of partCols) {
        const v = firstNum(r[ci]);
        if (v !== undefined) metrics[pk] = v;
      }

      const eff = effByModel.get(key);
      const mal = malByModel.get(key);
      if (eff?.tokensM !== undefined) metrics.tokensM = eff.tokensM;
      if (eff?.runtimeHours !== undefined) metrics.runtimeHours = eff.runtimeHours;
      if (eff?.cost !== undefined) metrics.cost = eff.cost;
      if (mal !== undefined) metrics.malformedPct = mal;

      out.push({
        model,
        ...(openGeneral ? { open: true } : {}),
        score,
        ...(eff?.cost !== undefined ? { cost: eff.cost } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
