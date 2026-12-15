import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'pilaps',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.25459',
  feed: 'https://arxiv.org/html/2611.25459',
  terms: 'Table 3 from the PILaPS paper (arXiv:2611.25459, CC BY 4.0).',
  headline: 'Mean vanilla-prompting pragmatic accuracy averaged across the English and Chinese datasets from Table 3, with per-language averages in parts.',
  parts: {
    englishMean: { name: 'English Dataset Mean', unit: '%' },
    chineseMean: { name: 'Chinese Dataset Mean', unit: '%' },
  },
  stats: {
    englishConstructed: { name: 'English Constructed Avg', unit: '%' },
    englishDialogue: { name: 'English Dialogue-Derived Avg', unit: '%' },
    chineseConstructed: { name: 'Chinese Constructed Avg', unit: '%' },
    chineseDialogue: { name: 'Chinese Dialogue-Derived Avg', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.25459');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /vanilla prompting/i.test(t.caption));
    if (!tbl) throw new Error('PILaPS Table 3 not found');
    const sizes = tables.find((t) => /^Table 10: Models evaluated/.test(t.caption) && t.rows[0]?.[2] === 'Params.');
    const byModel = new Map<string, { en?: number; zh?: number; enC?: number; enD?: number; zhC?: number; zhD?: number }>();
    let lang: 'en' | 'zh' | '' = '';
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name) continue;
      if (/^English\s+Dataset/i.test(name)) { lang = 'en'; continue; }
      if (/^Chinese\s+Dataset/i.test(name)) { lang = 'zh'; continue; }
      if (!lang || /^Model$/i.test(name) || isRefRow(name)) continue;
      const constructed = firstNum(r[8]);
      const dialogue = firstNum(r[13]);
      const mean = firstNum(r[14]);
      if (mean === undefined) continue;
      const rec = byModel.get(name) ?? {};
      if (lang === 'en') { rec.en = mean; rec.enC = constructed; rec.enD = dialogue; }
      else { rec.zh = mean; rec.zhC = constructed; rec.zhD = dialogue; }
      byModel.set(name, rec);
    }
    const rows: LeaderboardRow[] = [];
    for (const [name, rec] of byModel) {
      if (rec.en === undefined || rec.zh === undefined) continue;
      const size = sizes?.rows.find((r) => r[0] === name)?.[2]?.match(/^(\d+(?:\.\d+)?)B$/);
      rows.push({
        ...(size ? { params: Number(size[1]) } : {}),
        model: guardSnapshot(name),
        score: round((rec.en + rec.zh) / 2, 2),
        metrics: {
          englishMean: rec.en,
          chineseMean: rec.zh,
          ...(rec.enC !== undefined ? { englishConstructed: rec.enC } : {}),
          ...(rec.enD !== undefined ? { englishDialogue: rec.enD } : {}),
          ...(rec.zhC !== undefined ? { chineseConstructed: rec.zhC } : {}),
          ...(rec.zhD !== undefined ? { chineseDialogue: rec.zhD } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
