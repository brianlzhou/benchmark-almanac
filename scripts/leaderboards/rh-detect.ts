import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-nac-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Gemini 3.1 FL': 'Gemini 3.1 Flash-Lite',
};

const board: Leaderboard = {
  benchmark: 'rh-detect',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.10947',
  feed: 'https://arxiv.org/html/2610.10947',
  terms: 'Tables 2, 5 and S6 from the RH-Detect paper (arXiv:2610.10947, CC BY 4.0).',
  headline: 'Pooled reward-hacking detection accuracy (scaled to percentage) across 5,021 evaluation units.',
  stats: {
    rawTranscriptAuroc: { name: 'Raw transcript AUROC', unit: 'score', note: 'Table 5(b) uses a fixed subset of 800 examples.' },
    ...Object.fromEntries(['Accuracy', 'BalancedAccuracy', 'AUROC', 'AUPRC', 'TPR'].map(key => [
      'difference' + key, { name: (key === 'BalancedAccuracy' ? 'Balanced accuracy' : key) + ' difference', unit: 'score',
        note: 'Table S6 reports other sources minus MALT plus TRACE in the original fractional units.' },
    ])),
    auroc: { name: 'Pooled AUROC', unit: 'score' },
    avgAuroc: { name: 'Per-Source Avg AUROC', unit: 'score' },
    fpr: { name: 'False Positive Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.10947');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /AUROC/i.test(t.caption));
    if (!tbl) throw new Error('RH-Detect Table 2 not found');
    const comparison = tables.find(t => /^Table S6:/.test(t.caption) && t.rows[0]?.[1] === 'Δ Acc. [CI]');
    const api = tables.find(t => /^Table 5:/.test(t.caption) && t.rows[1]?.join('|') === 'Condition|Qwen Flash|GPT-5 Nano');
    if (!comparison || !api) throw new Error('RH-Detect: comparison tables changed');
    const e1 = api.rows.find(r => r[0] === 'E1: Raw transcript');
    const byModel = new Map<string, Record<string, number>>();
    for (const r of comparison.rows.slice(1)) {
      const result: Record<string, number> = {};
      for (const [j, key] of ['Accuracy', 'BalancedAccuracy', 'AUROC', 'AUPRC', 'TPR'].entries()) {
        const pair = r[j + 1]?.replace(/\s+/g, '').match(/^([+-]?\d+\.\d+)\[([+-]?\d+\.\d+),([+-]?\d+\.\d+)\]$/);
        if (!pair) throw new Error('RH-Detect: malformed Table S6 difference');
        const prefix = 'difference' + key;
        result[prefix] = Number(pair[1]);
        result[prefix + 'Low'] = Number(pair[2]);
        result[prefix + 'High'] = Number(pair[3]);
      }
      byModel.set(r[0], result);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const acc = firstNum(r[2]);
      const auroc = firstNum(r[3]);
      const avgAuroc = firstNum(r[4]);
      const fpr = firstNum(r[5]);
      if (acc === undefined) continue;
      const comparisonColumn = name === 'Qwen 3.5 Flash' ? 1 : name === 'GPT-5 Nano' ? 2 : undefined;
      const rawAuroc = comparisonColumn === undefined ? undefined : firstNum(e1?.[comparisonColumn]);
      rows.push({
        model: guardSnapshot(MODEL_MAP[name] ?? name),
        score: round(acc * 100, 1),
        metrics: {
          ...byModel.get(name),
          ...(rawAuroc !== undefined ? { rawTranscriptAuroc: rawAuroc } : {}),
          ...(auroc !== undefined ? { auroc } : {}),
          ...(avgAuroc !== undefined ? { avgAuroc } : {}),
          ...(fpr !== undefined ? { fpr: round(fpr * 100, 1) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
