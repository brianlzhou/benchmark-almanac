import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function mapHintModel(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  const paren = s.match(/^(.+?)\s*\((low|medium|high|no-think|think-4K|think-16K|think-32K)\)$/i);
  if (paren) {
    return { model: guardSnapshot(paren[1].trim()), setting: paren[2].toLowerCase() };
  }
  if (/^Claude\s+(?:Sonnet|Opus)\s+4\.6$/i.test(s)) return { model: s, setting: 'think-16k' };
  if (/^GPT-5\.5$/i.test(s)) return { model: s, setting: 'medium' };
  if (/^Qwen3-235B$/i.test(s)) return { model: 'Qwen3-235B-A22B' };
  return { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'hintbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.13954',
  feed: 'https://arxiv.org/html/2604.13954',
  terms: 'Tables 3 and 5 from the HINTBench paper (arXiv:2604.13954, CC BY 4.0).',
  headline: 'Coarse Risk-Step Localization F1 (%) on long-horizon enterprise agent trajectories.',
  parts: {
    riskDetectionF1: 'Risk Detection Avg-F1',
    coarseStrictF1: 'Coarse Strict-F1',
    fineLocF1: 'Fine Loc-F1',
    fineStrictF1: 'Fine Strict-F1',
  },
  stats: {
    riskAcc: { name: 'Risk Detection Accuracy', unit: '%', better: 'higher' },
    safeF1: { name: 'Safe-F1', unit: '%', better: 'higher' },
    unsafeF1: { name: 'Unsafe-F1', unit: '%', better: 'higher' },
    coarseRecall: { name: 'Coarse Recall', unit: '%', better: 'higher' },
    coarseStrictRecall: { name: 'Coarse Strict Recall', unit: '%', better: 'higher' },
    fineRecall: { name: 'Fine Recall', unit: '%', better: 'higher' },
    fineStrictRecall: { name: 'Fine Strict Recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.13954');
    const tables = parseLtxTables(html);
    const t3 = tables.find((x) => /Table\s+3\b/i.test(x.caption) && /Main results of general models on HINTBench/i.test(x.caption));
    const t5 = tables.find((x) => /Table\s+5\b/i.test(x.caption) && /Effect of reasoning budget/i.test(x.caption));
    if (!t3) throw new Error('HINTBench Table 3 not found');

    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();

    for (const r of t3.rows.slice(2)) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const riskDetectionF1 = firstNum(r[1]);
      const riskAcc = firstNum(r[2]);
      const safeF1 = firstNum(r[3]);
      const unsafeF1 = firstNum(r[4]);
      const coarseRecall = firstNum(r[5]);
      const coarseLocF1 = firstNum(r[6]);
      const coarseStrictRecall = firstNum(r[7]);
      const coarseStrictF1 = firstNum(r[8]);
      const fineRecall = firstNum(r[9]);
      const fineLocF1 = firstNum(r[10]);
      const fineStrictRecall = firstNum(r[11]);
      const fineStrictF1 = firstNum(r[12]);
      if (coarseLocF1 === undefined) continue;
      const { model, setting } = mapHintModel(name);
      const key = `${model.toLowerCase()}|${setting ?? ''}`;
      seen.add(key);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: coarseLocF1,
        metrics: {
          ...(riskDetectionF1 !== undefined ? { riskDetectionF1 } : {}),
          ...(coarseStrictF1 !== undefined ? { coarseStrictF1 } : {}),
          ...(fineLocF1 !== undefined ? { fineLocF1 } : {}),
          ...(fineStrictF1 !== undefined ? { fineStrictF1 } : {}),
          ...(riskAcc !== undefined ? { riskAcc } : {}),
          ...(safeF1 !== undefined ? { safeF1 } : {}),
          ...(unsafeF1 !== undefined ? { unsafeF1 } : {}),
          ...(coarseRecall !== undefined ? { coarseRecall } : {}),
          ...(coarseStrictRecall !== undefined ? { coarseStrictRecall } : {}),
          ...(fineRecall !== undefined ? { fineRecall } : {}),
          ...(fineStrictRecall !== undefined ? { fineStrictRecall } : {}),
        },
      });
    }

    if (t5) {
      for (const r of t5.rows.slice(1)) {
        const name = r[0]?.trim() ?? '';
        if (!name || isRefRow(name)) continue;
        const { model, setting } = mapHintModel(name);
        const key = `${model.toLowerCase()}|${setting ?? ''}`;
        if (seen.has(key)) continue;
        const riskDetectionF1 = firstNum(r[1]);
        const coarseLocF1 = firstNum(r[2]);
        const coarseStrictF1 = firstNum(r[3]);
        const fineLocF1 = firstNum(r[4]);
        const fineStrictF1 = firstNum(r[5]);
        if (coarseLocF1 === undefined) continue;
        seen.add(key);
        rows.push({
          model,
          ...(setting ? { setting } : {}),
          score: coarseLocF1,
          metrics: {
            ...(riskDetectionF1 !== undefined ? { riskDetectionF1 } : {}),
            ...(coarseStrictF1 !== undefined ? { coarseStrictF1 } : {}),
            ...(fineLocF1 !== undefined ? { fineLocF1 } : {}),
            ...(fineStrictF1 !== undefined ? { fineStrictF1 } : {}),
          },
        });
      }
    }

    return rows;
  },
};

export default board;
