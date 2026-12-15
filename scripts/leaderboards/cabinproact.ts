import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1568.pdf';

const board: Leaderboard = {
  benchmark: 'cabinproact',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1568/',
  feed: FEED,
  terms: 'Table 2 from the CabinProAct Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Strict Change F1 (%) on the 350-case real-world CabinProAct benchmark under zero-shot and few-shot prompting (Table 2), with Device Positive F1, Change IoU, precision, and recall in stats.',
  stats: {
    devicePositiveF1: { name: 'Device Positive F1', unit: '%', better: 'higher' },
    changeIou: { name: 'Change IoU', unit: '%', better: 'higher' },
    strictPrecision: { name: 'Strict Change Precision', unit: '%', better: 'higher' },
    strictRecall: { name: 'Strict Change Recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Setting\s+Model\s+Device Positive F1\s+Strict Change F1\s+Change IoU/,
      /Table 2:\s*Primary evaluation/,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    // Table 2 has 6 Zero-shot rows, 6 Few-shot rows, then 1 SFT row (row-span labels appear mid-block)
    const parsed: { rawModel: string; isSft: boolean; vals: number[] }[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(Zero-shot|Few-shot|SFT)\s+)?([A-Za-z][A-Za-z0-9.\- ]{2,25}?)\s{2,}(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s*$/,
      );
      if (!m) continue;
      const rawModel = cleanCell(m[2]);
      if (!rawModel || isRefRow(rawModel)) continue;
      parsed.push({
        rawModel,
        isSft: m[1] === 'SFT',
        vals: m.slice(3, 8).map(Number),
      });
    }
    if (parsed.length !== 13) throw new Error(`CabinProAct Table 2 parse incomplete: ${parsed.length}`);
    for (let i = 0; i < parsed.length; i++) {
      const p = parsed[i];
      const [devF1, strictF1, iou, prec, rec] = p.vals;
      if (p.isSft || i === 12) {
        // Keep domain SFT checkpoint distinct so it never credits stock Qwen3-VL-8B
        rows.push({
          model: `${p.rawModel} (CabinProAct SFT)`,
          score: strictF1,
          metrics: { devicePositiveF1: devF1, changeIou: iou, strictPrecision: prec, strictRecall: rec },
        });
      } else {
        const setting = i < 6 ? 'Zero-shot' : 'Few-shot';
        rows.push({
          model: guardSnapshot(p.rawModel),
          setting,
          score: strictF1,
          metrics: { devicePositiveF1: devF1, changeIou: iou, strictPrecision: prec, strictRecall: rec },
        });
      }
    }
    return rows;
  },
};

export default board;
