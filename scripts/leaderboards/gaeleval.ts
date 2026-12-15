import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2604.02135';

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (/^Gemini 3 Pro Prev/i.test(s)) return 'Gemini 3 Pro Preview';
  if (/^Gemini 3 Flash Prev/i.test(s)) return 'Gemini 3 Flash Preview';
  if (/^GPT-4o Mini$/i.test(s)) return 'GPT-4o-mini';
  if (/^DeepSeek R1$/i.test(s)) return 'DeepSeek-R1 (snapshot unspecified)';
  if (/^Gemini 2\.5 Flash$/i.test(s)) return 'Gemini 2.5 Flash (snapshot unspecified)';
  if (/^GPT-4o$/i.test(s)) return 'GPT-4o (snapshot unspecified)';
  if (/^GPT OSS 120B$/i.test(s)) return 'gpt-oss-120b';
  if (/^GPT OSS 20B$/i.test(s)) return 'gpt-oss-20b';
  if (/^GLM 4\.7$/i.test(s)) return 'GLM-4.7';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'gaeleval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'MCQA, translation, and cultural knowledge Q&A results (Tables 4, 6, and 7) in GaelEval (arXiv:2604.02135, CC BY 4.0).',
  headline: 'Accuracy (%) on the 120-item Scottish Gaelic morphosyntactic MCQA benchmark under Gaelic and English prompting, paired with cultural Q&A and translation metrics.',
  parts: {
    culturalQa: { name: 'Cultural Q&A', unit: '%', better: 'higher', note: 'Accuracy (%) on the 6,802-item Scottish Gaelic cultural knowledge Q&A task (Table 7).' },
  },
  stats: {
    enToGdBleu: { name: 'EN to GD BLEU', unit: 'score', better: 'higher', note: 'English-to-Gaelic translation BLEU score (Table 6).' },
    enToGdChrf: { name: 'EN to GD chrF', unit: 'score', better: 'higher', note: 'English-to-Gaelic translation chrF score (Table 6).' },
    gdToEnBleu: { name: 'GD to EN BLEU', unit: 'score', better: 'higher', note: 'Gaelic-to-English translation BLEU score (Table 6).' },
    gdToEnChrf: { name: 'GD to EN chrF', unit: 'score', better: 'higher', note: 'Gaelic-to-English translation chrF score (Table 6).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t4 = findTable(html, /Table\s+4\s*:.*MCQA accuracy/i);
    const t6 = findTable(html, /Table\s+6\s*:.*BLEU and chrF scores/i);
    const t7 = findTable(html, /Table\s+7\s*:.*cultural knowledge Q&A/i);

    const trans = new Map<string, { enBleu?: number; enChrf?: number; gdBleu?: number; gdChrf?: number }>();
    for (const r of t6.rows) {
      if (r.length < 5) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^BLEU$/i.test(raw)) continue;
      const enBleu = num(r[1]);
      if (enBleu == null) continue;
      trans.set(normModel(raw), {
        enBleu,
        enChrf: num(r[2]),
        gdBleu: num(r[3]),
        gdChrf: num(r[4]),
      });
    }

    const cultural = new Map<string, { gd?: number; en?: number }>();
    for (const r of t7.rows) {
      if (r.length < 3) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^Model$/i.test(raw) || /^Mean\b/i.test(raw)) continue;
      const gd = num(r[1]);
      const en = num(r[2]);
      if (gd == null && en == null) continue;
      cultural.set(normModel(raw), { gd, en });
    }

    const entries: LeaderboardRow[] = [];
    for (const r of t4.rows) {
      if (r.length < 3) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^Model/i.test(raw) || /^Humans\b/i.test(raw) || /^Mean\b/i.test(raw)) continue;
      const gd = num(r[1]);
      const en = num(r[2]);
      const model = normModel(raw);
      const cul = cultural.get(model);
      const tr = trans.get(model);

      if (gd != null) {
        const metrics: Record<string, number> = {};
        if (cul?.gd != null) metrics.culturalQa = cul.gd;
        if (tr?.enBleu != null) metrics.enToGdBleu = tr.enBleu;
        if (tr?.enChrf != null) metrics.enToGdChrf = tr.enChrf;
        if (tr?.gdBleu != null) metrics.gdToEnBleu = tr.gdBleu;
        if (tr?.gdChrf != null) metrics.gdToEnChrf = tr.gdChrf;
        entries.push({ model, setting: 'gaelic', score: gd, metrics });
      }
      if (en != null) {
        const metrics: Record<string, number> = {};
        if (cul?.en != null) metrics.culturalQa = cul.en;
        entries.push({ model, setting: 'english', score: en, metrics });
      }
    }
    return entries;
  },
};

export default board;
