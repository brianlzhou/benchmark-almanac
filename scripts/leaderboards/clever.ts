// CLEVER (UT Austin): end-to-end formal verification in Lean 4 on 161 HumanEval-derived tasks.
// Reads the Detailed Performance Breakdown table (Table 1) on trishullab.github.io/clever/leaderboard.html
// for End-to-End certified pass rate (%) plus Spec/Implementation compilation and proof rates, and appends
// any additional multi-model entry from Table 0 (Summary).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://trishullab.github.io/clever/leaderboard.html';
const UNDATED = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]turbo)?|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]5[- ]?pro|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1))$/i;

function cleanModel(raw: string): string {
  const s = raw.replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\s]+/u, '').trim();
  if (/^claude[- ]?3\.7$/i.test(s)) return 'Claude 3.7 Sonnet';
  return UNDATED.test(s) ? `${s} (snapshot unspecified)` : s;
}

const board: Leaderboard = {
  benchmark: 'clever',
  url: URL,
  feed: URL,
  terms: 'Public GitHub Pages leaderboard published by the CLEVER authors; the repository is MIT-licensed and robots.txt returns 404.',
  parts: {
    specCompiled: { name: 'Spec compiled', group: 'Spec certification', unit: '%', better: 'higher' },
    specProved: { name: 'Spec proved', group: 'Spec certification', unit: '%', better: 'higher' },
    implCompiled: { name: 'Implementation compiled', group: 'Implementation certification', unit: '%', better: 'higher' },
    implProved: { name: 'Implementation proved', group: 'Implementation certification', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const all = tables(html);
    const detail = all.find((t) => t[0]?.some((c) => /End-to-End/i.test(c.text)) && t[0]?.some((c) => /Spec Certification/i.test(c.text)));
    if (!detail) throw new Error('CLEVER detailed breakdown table not found');
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const r of detail.slice(2)) {
      if (r.length < 7) continue;
      const rawName = r[0]?.text.trim();
      const approach = r[1]?.text.trim();
      const score = num(r[6]?.text);
      if (!rawName || score === undefined) continue;
      const open = rawName.includes('💚') ? true : rawName.includes('💙') ? false : undefined;
      const model = cleanModel(rawName);
      const metrics: Record<string, number> = {};
      const sc = num(r[2]?.text), sp = num(r[3]?.text), ic = num(r[4]?.text), ip = num(r[5]?.text);
      if (sc !== undefined) metrics.specCompiled = sc;
      if (sp !== undefined) metrics.specProved = sp;
      if (ic !== undefined) metrics.implCompiled = ic;
      if (ip !== undefined) metrics.implProved = ip;
      seen.add(`${model}|${approach}`.toLowerCase());
      rows.push({
        model,
        score,
        setting: approach || undefined,
        open,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    const summary = all.find((t) => t[0]?.some((c) => /End-to-End Code Generation/i.test(c.text)));
    if (summary) {
      for (const r of summary.slice(1)) {
        if (r.length < 4) continue;
        const rawName = r[1]?.text.trim();
        const approach = r[2]?.text.trim();
        const frac = r[3]?.text.match(/(\d+)\s*\/\s*(\d+)/);
        if (!rawName || !frac) continue;
        const model = cleanModel(rawName);
        if (seen.has(`${model}|${approach}`.toLowerCase())) continue;
        const den = Number(frac[2]);
        const score = den > 0 ? Math.round((Number(frac[1]) / den) * 100000) / 1000 : undefined;
        if (score === undefined) continue;
        const blend = model.includes(' + ')
          ? model.split(' + ').map((p) => p.replace(/\s*\([^)]*\)\s*/g, '').trim()).filter(Boolean)
          : undefined;
        rows.push({
          model: blend ? blend[0] : model,
          ...(blend && blend.length > 1 ? { models: blend } : {}),
          score,
          setting: approach || undefined,
          open: rawName.includes('💚') ? true : rawName.includes('💙') ? false : undefined,
        });
      }
    }
    if (rows.length < 5) throw new Error(`CLEVER expected >= 5 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
