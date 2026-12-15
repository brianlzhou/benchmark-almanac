import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  const s = cleanCell(raw.replace(/\(\d{4}\.\d+\)/g, ''))
    .replace(/^GPT5\.4-mini$/i, 'GPT-5.4-mini')
    .replace(/^Gemini3\.1-flash-lite$/i, 'Gemini 3.1 Flash-Lite Preview')
    .replace(/^Gemma4-31B-Instruct$/i, 'Gemma 4 31B IT');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'chiplayoutbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1569/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.1569.pdf',
  terms: 'Table 2 from the ChipLayoutBench paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Overall multimodal (Both text and image) accuracy (%) on semiconductor layout understanding tasks (Table 2), with Image-only and Text-only accuracies in stats.',
  stats: {
    imageOnlyAcc: { name: 'Image-only Modality Accuracy', unit: '%' },
    textOnlyAcc: { name: 'Text-only Modality Accuracy', unit: '%' },
    recDesc: { name: 'Recognition and Description (Both)', unit: '%' },
    locRet: { name: 'Localization and Retrieval (Both)', unit: '%' },
    geoAcc: { name: 'Geometric and Spatial Accuracy (Both)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Open-source models/, /Table 2:\s*Benchmark performance across modalities/, 9000);
    const byModel = new Map<string, { both?: number; img?: number; txt?: number; rec?: number; loc?: number; geo?: number }>();
    let currentModel = '';
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.*?)\s+(Text|Image|Both)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const cand = cleanCell(m[1]);
      if (cand && !isRefRow(cand)) currentModel = cand;
      if (!currentModel) continue;
      const model = normalizeModel(currentModel);
      if (!byModel.has(model)) byModel.set(model, {});
      const e = byModel.get(model)!;
      if (m[2] === 'Both') {
        e.both = Number(m[3]);
        e.rec = Number(m[4]);
        e.loc = Number(m[5]);
        e.geo = Number(m[6]);
      } else if (m[2] === 'Image') {
        e.img = Number(m[3]);
      } else {
        e.txt = Number(m[3]);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [model, e] of byModel) {
      if (e.both === undefined) continue;
      rows.push({
        model,
        score: e.both,
        metrics: {
          ...(e.img !== undefined ? { imageOnlyAcc: e.img } : {}),
          ...(e.txt !== undefined ? { textOnlyAcc: e.txt } : {}),
          ...(e.rec !== undefined ? { recDesc: e.rec } : {}),
          ...(e.loc !== undefined ? { locRet: e.loc } : {}),
          ...(e.geo !== undefined ? { geoAcc: e.geo } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
