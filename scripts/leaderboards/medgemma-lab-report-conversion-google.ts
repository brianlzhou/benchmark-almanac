// MedGemma lab report conversion (PDF-to-JSON): EHR Dataset 2 and EHR Dataset 3 Macro and Micro F1 from the MedGemma model card.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';

const PAGE = 'https://developers.google.com/health-ai-developer-foundations/medgemma/model-card';

const board: Leaderboard = {
  benchmark: 'medgemma-lab-report-conversion-google',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (PDF-to-JSON structured extraction table)`,
  headline: 'Plain mean of Macro F1 on EHR Dataset 2 and EHR Dataset 3 clinical PDF lab report sets.',
  terms: 'Public Google Health AI Developer Foundations model card. Benchmark Almanac credits Google and links the source.',
  parts: {
    ehrDataset2: { name: 'EHR Dataset 2', note: 'Macro F1 on de-identified clinical PDF lab reports.' },
    ehrDataset3: { name: 'EHR Dataset 3', note: 'Macro F1 on de-identified clinical PDF lab reports.' },
  },
  measures: {
    ehrDataset2: 'ehr-dataset-2',
    ehrDataset3: 'ehr-dataset-3',
  },
  stats: {
    ehrDataset2Micro: { name: 'EHR Dataset 2 Micro F1', unit: '%', better: 'higher' },
    ehrDataset3Micro: { name: 'EHR Dataset 3 Micro F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const all = tables(await fetchText(PAGE));
    const t = all.find((tbl) => tbl.some((r) => r[0]?.text.includes('EHR Dataset 2')));
    if (!t) throw new Error('MedGemma PDF-to-JSON table missing');
    const models = t[0].slice(2).map((c) => c.text.trim());
    const idx2 = t.findIndex((r) => r[0]?.text.includes('EHR Dataset 2'));
    const idx3 = t.findIndex((r) => r[0]?.text.includes('EHR Dataset 3'));
    if (idx2 < 0 || idx3 < 0) throw new Error('EHR Dataset 2/3 rows missing');
    const getVals = (row: typeof t[0], offset: number) => row.slice(offset).map((c) => num(c.text));
    const d2Macro = getVals(t[idx2], 2);
    const d2Micro = getVals(t[idx2 + 1], t[idx2 + 1].length === t[idx2].length ? 2 : 1);
    const d3Macro = getVals(t[idx3], 2);
    const d3Micro = getVals(t[idx3 + 1], t[idx3 + 1].length === t[idx3].length ? 2 : 1);
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < models.length; i++) {
      const m2 = d2Macro[i], m3 = d3Macro[i];
      if (!models[i] || m2 === undefined || m3 === undefined) continue;
      const metrics: Record<string, number> = { ehrDataset2: m2, ehrDataset3: m3 };
      if (d2Micro[i] !== undefined) metrics.ehrDataset2Micro = d2Micro[i]!;
      if (d3Micro[i] !== undefined) metrics.ehrDataset3Micro = d3Micro[i]!;
      rows.push({
        model: models[i],
        score: Math.round(((m2 + m3) / 2) * 100) / 100,
        metrics,
      });
    }
    if (!rows.length) throw new Error('MedGemma lab report conversion rows missing');
    return rows;
  },
};

export default board;
