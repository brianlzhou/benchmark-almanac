// StyleInstructCaps (Johns Hopkins University and UT Dallas), read from the official project page.
// Headline score is LLM metadata groundedness (Meta score, 0 to 10); keeps hallucination severity,
// instruction-following score/rate, and speaker clustering/verification metrics across ID-balanced and UD-VCTK.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';

const URL = 'https://styleinstructcaps.github.io/';

const board: Leaderboard = {
  benchmark: 'styleinstructcaps',
  url: URL,
  feed: URL,
  notModels: /^Oracle caption\b/i,
  terms: 'Public StyleInstructCaps project page results. The almanac credits and links styleinstructcaps.github.io.',
  aliases: {
    'Voxtral-Small-24B': 'voxtral-small',
  },
  stats: {
    hallucination: { name: 'Hallucination severity', unit: 'score', better: 'lower' },
    lowHallucinationPct: { name: 'Low hallucination share', unit: '%', better: 'higher' },
    midHallucinationPct: { name: 'Mid hallucination share', unit: '%', better: 'lower' },
    highHallucinationPct: { name: 'High hallucination share', unit: '%', better: 'lower' },
    ifaScore: { name: 'Instruction-following score', unit: 'score', better: 'higher' },
    ifaRate: { name: 'Instruction-following rate', unit: '%', better: 'higher' },
    idAri: { name: 'ID-balanced ARI', unit: 'score', better: 'higher' },
    idNmi: { name: 'ID-balanced NMI', unit: 'score', better: 'higher' },
    idPurity: { name: 'ID-balanced purity', unit: 'score', better: 'higher' },
    idInterSep: { name: 'ID-balanced inter-separation', unit: 'score', better: 'higher' },
    idEer: { name: 'ID-balanced EER', unit: 'score', better: 'lower' },
    idAuc: { name: 'ID-balanced AUC', unit: 'score', better: 'higher' },
    udAri: { name: 'UD-VCTK ARI', unit: 'score', better: 'higher' },
    udNmi: { name: 'UD-VCTK NMI', unit: 'score', better: 'higher' },
    udPurity: { name: 'UD-VCTK purity', unit: 'score', better: 'higher' },
    udInterSep: { name: 'UD-VCTK inter-separation', unit: 'score', better: 'higher' },
    udEer: { name: 'UD-VCTK EER', unit: 'score', better: 'lower' },
    udAuc: { name: 'UD-VCTK AUC', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const allTables = tables(html);
    const main = allTables.find((t) => {
      const flat = (t[1] ?? []).map((c) => c.text.toLowerCase()).join(' ');
      return flat.includes('meta score') && flat.includes('ifa score');
    });
    if (!main || main.length < 3) throw new Error('StyleInstructCaps main results table missing');

    const speakerTbl = allTables.find((t) => {
      const flat = (t[1] ?? []).map((c) => c.text.toLowerCase()).join(' ');
      return flat.includes('ari') && flat.includes('nmi') && flat.includes('eer');
    });
    const speakerByModel = new Map<string, Record<string, number>>();
    if (speakerTbl && speakerTbl.length > 2) {
      const sKeys = ['idAri', 'idNmi', 'idPurity', 'idInterSep', 'idEer', 'idAuc', 'udAri', 'udNmi', 'udPurity', 'udInterSep', 'udEer', 'udAuc'];
      for (const row of speakerTbl.slice(2)) {
        const mName = row[0]?.text.trim() ?? '';
        if (!mName || row.length < 13) continue;
        const m: Record<string, number> = {};
        for (let i = 0; i < sKeys.length; i++) {
          const v = num(row[1 + i]?.text);
          if (v != null) m[sKeys[i]] = v;
        }
        if (Object.keys(m).length) speakerByModel.set(mName.toLowerCase(), m);
      }
    }

    const rows: LeaderboardRow[] = [];
    const mainKeys = ['hallucination', 'lowHallucinationPct', 'midHallucinationPct', 'highHallucinationPct', 'ifaScore', 'ifaRate'];
    for (const cells of main.slice(2)) {
      if (cells.length < 8) continue;
      const model = cells[0]?.text.trim() ?? '';
      const score = num(cells[1]?.text);
      if (!model || score == null) continue;
      const metrics: Record<string, number> = { ...(speakerByModel.get(model.toLowerCase()) ?? {}) };
      for (let i = 0; i < mainKeys.length; i++) {
        const v = num(cells[2 + i]?.text);
        if (v != null) metrics[mainKeys[i]] = v;
      }
      rows.push({
        model,
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (!rows.length) throw new Error('StyleInstructCaps parsed 0 rows');
    return rows;
  },
};

export default board;
