import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.27942';

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (/^Gemma3-(\d+B)-IT$/i.test(s)) return s.replace(/^Gemma3-/i, 'Gemma 3 ').replace(/-IT$/i, '');
  if (/^Qwen3-VL-(2B|4B|8B)$/i.test(s)) return `${s} (variant unspecified)`;
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'jawildtext',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Main evaluation results across Dense STVQA, Receipt KIE, and Handwriting OCR (Tables 5 and 6) in JaWildText (arXiv:2603.27942, CC BY 4.0).',
  headline: 'Overall score (%) averaged across Dense Scene Text VQA accuracy, Receipt KIE F1, and Handwriting OCR (1 - CER) over 3,241 Japanese real-world instances.',
  parts: {
    receiptDate: { name: 'Date accuracy', group: 'Receipt KIE fields', unit: '%', better: 'higher' },
    receiptTime: { name: 'Time accuracy', group: 'Receipt KIE fields', unit: '%', better: 'higher' },
    denseStvqa: { name: 'Dense STVQA', unit: '%', better: 'higher', note: 'Dense Scene Text VQA accuracy (%, Table 5).' },
    receiptKie: { name: 'Receipt KIE', unit: '%', better: 'higher', note: 'Receipt Key Information Extraction F1 (%, Table 5).' },
    handwritingOcr: { name: 'Handwriting OCR', unit: '%', better: 'higher', note: 'Page-level Handwriting OCR 1 - CER score (%, Table 5).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t5 = findTable(html, /Table\s+5\s*:.*Results on the JaWildText benchmark/i);
    const t6 = findTable(html, /Table\s+6\s*:.*Receipt KIE field-level accuracy/i);
    if (t6.rows[0]?.slice(5, 7).join('|') !== 'Date|Time') throw new Error('jawildtext: Table 6 columns changed');
    const receipts = new Map(t6.rows.slice(1).map(r => [cleanText(r[0]), r]));
    const entries: LeaderboardRow[] = [];
    for (const r of t5.rows) {
      if (r.length < 6) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^Model$/i.test(raw)) continue;
      const overall = num(r[2]);
      if (overall == null) continue;
      const metrics: Record<string, number> = {};
      const fields = receipts.get(raw);
      if (fields) {
        const date = num(fields[5]); if (date != null) metrics.receiptDate = Math.round(date * 10000) / 100;
        const time = num(fields[6]); if (time != null) metrics.receiptTime = Math.round(time * 10000) / 100;
      }
      const stvqa = num(r[3]); if (stvqa != null) metrics.denseStvqa = Math.round(stvqa * 10000) / 100;
      const kie = num(r[4]); if (kie != null) metrics.receiptKie = Math.round(kie * 10000) / 100;
      const ocr = num(r[5]); if (ocr != null) metrics.handwritingOcr = Math.round(ocr * 10000) / 100;
      const paramsNum = num(r[1]);
      entries.push({
        model: normModel(raw),
        score: Math.round(overall * 10000) / 100,
        metrics,
        ...(paramsNum != null && paramsNum > 0 ? { params: paramsNum } : {}),
      });
    }
    return entries;
  },
};

export default board;
