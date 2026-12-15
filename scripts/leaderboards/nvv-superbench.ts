import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'gemini 2.5 pro': 'Gemini 2.5 Pro TTS',
  'gemini 2.5 flash': 'Gemini 2.5 Flash TTS',
};

const board: Leaderboard = {
  benchmark: 'nvv-superbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.16211',
  feed: 'https://arxiv.org/html/2604.16211',
  terms: 'Tables 3 and 4 from the NVV-SuperBench paper (arXiv:2604.16211, CC BY 4.0).',
  headline: 'Bilingual human listening mean score (% of 5-point scale, scaled x20) across Overall Naturalness, Overall Quality, and NVV Perceptual Effect on English and Chinese for systems evaluated on both languages.',
  parts: {
    english: 'English',
    chinese: 'Chinese',
    naturalness: 'Overall Naturalness',
    quality: 'Overall Quality',
    nvvPe: 'NVV Perceptual Effect',
  },
  stats: {
    naturalnessRaw: { name: 'Naturalness (raw 1 to 5)', unit: 'score', better: 'higher' },
    qualityRaw: { name: 'Quality (raw 1 to 5)', unit: 'score', better: 'higher' },
    nvvPeRaw: { name: 'NVV Perceptual Effect (raw 0 to 5)', unit: 'score', better: 'higher' },
    werEn: { name: 'English WER', unit: '%', better: 'lower' },
    cerZh: { name: 'Chinese CER', unit: '%', better: 'lower' },
    dnsmosOvrl: { name: 'DNSMOS Overall', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.16211');
    const tables = parseLtxTables(html);
    const t3 = tables.find((x) => /Table\s+3\b/i.test(x.caption) && /Objective results/i.test(x.caption));
    const t4 = tables.find((x) => /Table\s+4\b/i.test(x.caption) && /Subjective results/i.test(x.caption));
    if (!t4) throw new Error('NVV-SuperBench Table 4 not found');

    const objMap = new Map<string, { werEn?: number; cerZh?: number; dnsEn?: number; dnsZh?: number }>();
    if (t3) {
      for (const r of t3.rows.slice(2)) {
        const name = r[0]?.trim() ?? '';
        const lang = r[1]?.trim().toUpperCase() ?? '';
        if (!name || /\(w\/o NVV\)/i.test(name) || !/^(?:EN|ZH)$/.test(lang)) continue;
        const wer = firstNum(r[2]);
        const ovrl = firstNum(r[5]);
        const e = objMap.get(name) ?? {};
        if (lang === 'EN') {
          e.werEn = wer;
          e.dnsEn = ovrl;
        } else {
          e.cerZh = wer;
          e.dnsZh = ovrl;
        }
        objMap.set(name, e);
      }
    }

    type LangVals = { nat: number; qual: number; pe: number };
    const subjMap = new Map<string, { en?: LangVals; zh?: LangVals }>();
    for (const r of t4.rows.slice(1)) {
      const name = r[0]?.trim() ?? '';
      const lang = r[1]?.trim().toUpperCase() ?? '';
      if (!name || !/^(?:EN|ZH)$/.test(lang) || isRefRow(name)) continue;
      const nat = firstNum(r[2]);
      const qual = firstNum(r[3]);
      const pe = firstNum(r[4]);
      if (nat === undefined || qual === undefined || pe === undefined) continue;
      const e = subjMap.get(name) ?? {};
      if (lang === 'EN') e.en = { nat, qual, pe };
      else e.zh = { nat, qual, pe };
      subjMap.set(name, e);
    }

    const rows: LeaderboardRow[] = [];
    for (const [rawName, v] of subjMap) {
      if (!v.en || !v.zh) continue;
      const enRaw = (v.en.nat + v.en.qual + v.en.pe) / 3;
      const zhRaw = (v.zh.nat + v.zh.qual + v.zh.pe) / 3;
      const natRaw = (v.en.nat + v.zh.nat) / 2;
      const qualRaw = (v.en.qual + v.zh.qual) / 2;
      const peRaw = (v.en.pe + v.zh.pe) / 2;
      const overallRaw = (enRaw + zhRaw) / 2;
      const obj = objMap.get(rawName);
      const dnsmos = obj?.dnsEn !== undefined && obj?.dnsZh !== undefined ? round((obj.dnsEn + obj.dnsZh) / 2, 2) : undefined;
      const model = MODEL_MAP[rawName.toLowerCase()] ?? rawName;
      rows.push({
        model,
        score: round(overallRaw * 20, 2),
        metrics: {
          english: round(enRaw * 20, 2),
          chinese: round(zhRaw * 20, 2),
          naturalness: round(natRaw * 20, 2),
          quality: round(qualRaw * 20, 2),
          nvvPe: round(peRaw * 20, 2),
          naturalnessRaw: round(natRaw, 2),
          qualityRaw: round(qualRaw, 2),
          nvvPeRaw: round(peRaw, 2),
          ...(obj?.werEn !== undefined ? { werEn: obj.werEn } : {}),
          ...(obj?.cerZh !== undefined ? { cerZh: obj.cerZh } : {}),
          ...(dnsmos !== undefined ? { dnsmosOvrl: dnsmos } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
