import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { verifiedFigure } from '../lib/boards/verified-ltx-result.ts';
import { num, tables } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2509.05209';

const r2 = (v: number) => Math.round(v * 100) / 100;

function cleanModel(raw: string): string {
  const s = raw.replace(/[†‡*]/g, '').replace(/\s+/g, ' ').trim();
  if (/^Llama-4-Scout-17B-16E-?$/i.test(s)) return 'Llama-4-Scout-17B-16E-Instruct';
  if (s === 'Gemini-2.5-Pro') return s + ' (snapshot unspecified)';
  return s;
}

const board: Leaderboard = {
  benchmark: 'mandarin-minority-mt-tencent',
  url: 'https://arxiv.org/abs/2509.05209',
  feed: FEED,
  static: 'paper',
  terms: 'Main evaluation table published in the Hunyuan-MT technical report on arXiv (2509.05209).',
  headline: 'XCOMET-XXL on the four Mandarin and minority language pairs. Table 4 gives fractions, which the Almanac multiplies by 100. Table 6 reports the base model on the 0–100 scale. The star denotes additional pretraining for translation.',
  notModels: /^Google-Translator$/i,
  aliases: {
    'GPT4.1': 'gpt-4-1',
    'DeepSeek-V3-0324': 'deepseek-v3-mar-2025',
    'Gemma-3-12B-IT': 'gemma-3-12b',
    'Gemma-3-27B-IT': 'gemma-3-27b',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama-4-Scout-17B-16E-Instruct': 'llama-4-scout',
    'Hunyuan-MT-7B': 'hunyuan-mt-7b',
  },
  stats: {
    cometKiwi: {
      name: 'CometKiwi',
      unit: '%',
      better: 'higher',
      note: 'Reference-free CometKiwi translation quality score scaled to 0 to 100%.',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = tables(verifiedFigure(html, 'S4.T4',
      '5d028d8020e3ff820337599f8bd359d60427b382cbecbebda45a15215bf71dc9'));
    const tbl = ts.find(
      (t) =>
        t.length >= 20 &&
        t[0]?.some((c) => /Mand\./i.test(c.text)) &&
        t.some((r) => /Hunyuan-MT-7B/.test(r[0]?.text ?? '')),
    );
    if (!tbl) throw new Error('Hunyuan-MT Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (let i = 2; i < tbl.length; i++) {
      const r = tbl[i];
      if (r.length < 9 || !/^XCOMET-XXL$/i.test(r[1]?.text.trim() ?? '')) continue;

      const model = cleanModel(r[0].text);
      const xcomet = num(r[8].text);
      if (!model || xcomet === undefined) continue;

      const metrics: Record<string, number> = {};
      const nextRow: { text: string }[] | undefined = tbl[i + 1];
      if (nextRow) {
        const kiwiIdx = /^CometKiwi$/i.test(nextRow[0]?.text.trim() ?? '')
          ? 7
          : /^CometKiwi$/i.test(nextRow[1]?.text.trim() ?? '')
            ? 8
            : -1;
        if (kiwiIdx > 0) {
          const kiwi = num(nextRow[kiwiIdx]?.text);
          if (kiwi !== undefined) metrics.cometKiwi = r2(kiwi * 100);
        }
      }

      rows.push({
        model,
        score: r2(xcomet * 100),
        metrics,
      });
    }
    if (rows.length !== 19 || rows.some(r => r.metrics?.cometKiwi === undefined))
      throw new Error('Incomplete MandarinMinority comparison');

    // Table 6 gives separate pretraining results. Keep the starred Tencent model distinct.
    const [base] = tables(verifiedFigure(html, 'S4.T6',
      '9744d00b2789d09c2369af56fe3ec6b0b1c700e54a7077da64fbc4e2349293e7'));
    const [label, , , , , xcomet, kiwi] = base[3].map(c => c.text);
    if (label !== 'Hunyuan-7B-Base ⋆' || xcomet !== '39.95' || kiwi !== '28.05')
      throw new Error('Review the MandarinMinority pretraining results');
    rows.push({
      model: 'Hunyuan-7B-Base⋆',
      setting: 'After translation pretraining',
      score: Number(xcomet),
      metrics: { cometKiwi: Number(kiwi) },
    });
    return rows;
  },
};

export default board;
