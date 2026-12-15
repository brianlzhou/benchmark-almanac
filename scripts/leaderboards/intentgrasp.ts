import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function table7Slug(urlOrCode: string): string {
  const s = urlOrCode.trim();
  const m = s.match(/huggingface\.co\/([^/\s]+\/[^/\s]+)/i);
  if (m) return m[1];
  return s;
}

const board: Leaderboard = {
  benchmark: 'intentgrasp',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.06832',
  feed: 'https://arxiv.org/html/2605.06832',
  terms: 'Tables 7, 8, and 9 from the IntentGrasp paper (arXiv:2605.06832, CC BY 4.0).',
  headline: 'Four-shuffle average accuracy on the 470-case IntentGrasp Gem Set evaluated identically across all 20 open-source and proprietary models.',
  stats: {
    allSetAvg: { name: 'All Set Average Accuracy', unit: '%', better: 'higher', note: 'Evaluated on full 12,909-case All Set for open models and 3 downsampled subsets for proprietary models.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.06832');
    const tables = parseLtxTables(html);
    const t7 = tables.find((t) => /Table\s+7\b/i.test(t.caption) && /sources of models/i.test(t.caption));
    const t8 = tables.find((t) => /Table\s+8\b/i.test(t.caption) && /open-source models on IntentGrasp/i.test(t.caption));
    const t9 = tables.find((t) => /Table\s+9\b/i.test(t.caption) && /proprietary models on IntentGrasp/i.test(t.caption));
    if (!t8 || !t9) throw new Error('IntentGrasp Table 8 or Table 9 not found');

    const ckpts = new Map<string, string>();
    if (t7) {
      for (const r of t7.rows) {
        const fam = r[0]?.trim() ?? '';
        const sz = r[1]?.trim() ?? '';
        const url = r[2]?.trim() ?? '';
        if (!fam || !sz || !url || /^(?:Open-source|Proprietary)/i.test(fam)) continue;
        const slug = table7Slug(url);
        ckpts.set(`${fam.toLowerCase()}|${sz.toLowerCase()}`, slug);
        // Table 9 uses GPT / Gemini / Claude while Table 7 uses GPT-5 / Gemini-3 / Claude-4
        ckpts.set(`${fam.replace(/-\d+$/, '').toLowerCase()}|${sz.toLowerCase()}`, slug);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t8.rows.slice(2)) {
      const fam = r[0]?.trim() ?? '';
      const sz = r[1]?.trim() ?? '';
      if (!fam || !sz || isRefRow(fam)) continue;
      const allSetAvg = firstNum(r[6]);
      const gemAvg = firstNum(r[11]);
      if (gemAvg === undefined) continue;
      const model = ckpts.get(`${fam.toLowerCase()}|${sz.toLowerCase()}`) ?? `${fam}-${sz}`;
      rows.push({
        model: guardSnapshot(model),
        score: gemAvg,
        metrics: {
          ...(allSetAvg !== undefined ? { allSetAvg } : {}),
        },
      });
    }

    for (const r of t9.rows.slice(2)) {
      const fam = r[0]?.trim() ?? '';
      const sz = r[1]?.trim() ?? '';
      if (!fam || !sz || isRefRow(fam)) continue;
      const allSetAvg = firstNum(r[5]);
      const gemAvg = firstNum(r[10]);
      if (gemAvg === undefined) continue;
      // Table 7 uses "Opus"/"Sonnet"/"Haiku" while Table 9 uses "Opus-4.7"/"Sonnet-4.6"/"Haiku-4.5"
      const shortSz = sz.replace(/-\d+\.\d+$/, '');
      const model =
        ckpts.get(`${fam.toLowerCase()}|${sz.toLowerCase()}`) ??
        ckpts.get(`${fam.toLowerCase()}|${shortSz.toLowerCase()}`) ??
        `${fam}-${sz}`;
      rows.push({
        model: guardSnapshot(model),
        score: gemAvg,
        metrics: {
          ...(allSetAvg !== undefined ? { allSetAvg } : {}),
        },
      });
    }

    return rows;
  },
};

export default board;
