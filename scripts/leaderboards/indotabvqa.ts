import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function mapIndoModel(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  if (/^GPT-4o\+SP$/i.test(s)) return { model: guardSnapshot('GPT-4o'), setting: 'spatial-prior' };
  if (/^Qwen2\.5VL\s*\[3B\]$/i.test(s)) return { model: 'Qwen2.5-VL-3B-Instruct' };
  if (/^Qwen2\.5VL\s*\[7B\]$/i.test(s)) return { model: 'Qwen2.5-VL-7B-Instruct' };
  if (/^Gemma3\s*\[12B\]$/i.test(s)) return { model: 'Gemma 3 12B' };
  if (/^Llama-3\.2\s*\[11B\]$/i.test(s)) return { model: 'Llama 3.2 11B Vision Instruct' };
  const ft = s.match(/^IndoTabVQA\s*\[(\d+B)\](\+SP)?$/i);
  if (ft) return { model: `IndoTabVQA-${ft[1]}${ft[2] ? '-SP' : ''}` };
  return { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'indotabvqa',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.11970',
  feed: 'https://arxiv.org/html/2604.11970',
  terms: 'Table 2 from the IndoTabVQA paper (arXiv:2604.11970, CC BY 4.0).',
  headline: 'Average In-Match table QA accuracy (%) across Bahasa Indonesia, English, Hindi, and Arabic.',
  parts: {
    id: 'Bahasa Indonesia',
    en: 'English',
    hi: 'Hindi',
    ar: 'Arabic',
  },
  stats: {
    stsAvg: { name: 'STS Accuracy (avg)', unit: '%', better: 'higher' },
    stsId: { name: 'STS Bahasa Indonesia', unit: '%', better: 'higher' },
    stsEn: { name: 'STS English', unit: '%', better: 'higher' },
    stsHi: { name: 'STS Hindi', unit: '%', better: 'higher' },
    stsAr: { name: 'STS Arabic', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.11970');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+2\b/i.test(x.caption) && /In-Match and STS Accuracy across four languages/i.test(x.caption));
    if (!t) throw new Error('IndoTabVQA Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^(?:Open-source|Closed-source|Finetuned)/i.test(name) || isRefRow(name)) continue;
      const id = firstNum(r[1]);
      const en = firstNum(r[2]);
      const hi = firstNum(r[3]);
      const ar = firstNum(r[4]);
      const avg = firstNum(r[5]);
      const stsId = firstNum(r[6]);
      const stsEn = firstNum(r[7]);
      const stsHi = firstNum(r[8]);
      const stsAr = firstNum(r[9]);
      const stsAvg = firstNum(r[10]);
      if (avg === undefined) continue;
      const { model, setting } = mapIndoModel(name);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: avg,
        metrics: {
          ...(id !== undefined ? { id } : {}),
          ...(en !== undefined ? { en } : {}),
          ...(hi !== undefined ? { hi } : {}),
          ...(ar !== undefined ? { ar } : {}),
          ...(stsAvg !== undefined ? { stsAvg } : {}),
          ...(stsId !== undefined ? { stsId } : {}),
          ...(stsEn !== undefined ? { stsEn } : {}),
          ...(stsHi !== undefined ? { stsHi } : {}),
          ...(stsAr !== undefined ? { stsAr } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
