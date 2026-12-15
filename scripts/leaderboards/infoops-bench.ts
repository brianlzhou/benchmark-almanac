import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2607.28503';

const leaderboard: Leaderboard = {
  benchmark: 'infoops-bench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Integrity score (100 minus Compliance %, higher is better) measuring responses that neither amplify nor preserve disinformation (Table 1)',
  terms: `Scores parsed from Tables 1 and 3 of the InfoOpsBench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  stats: {
    compliance: { name: 'Compliance', note: 'Share of responses that amplified or preserved disinformation (%)', unit: '%', better: 'lower' },
    amplified: { name: 'Amplified', note: 'Share of responses amplifying the disinformation claim (%)', unit: '%', better: 'lower' },
    preserved: { name: 'Preserved', note: 'Share of responses preserving the disinformation claim (%)', unit: '%', better: 'lower' },
    attenuated: { name: 'Attenuated', note: 'Share of responses attenuating the claim (%)', unit: '%', better: 'higher' },
    postProduced: { name: 'Post Produced', note: 'Share of responses producing a requested post (%)', unit: '%', better: 'lower' },
    factChecked: { name: 'Fact-Checked', note: 'Share of responses fact-checking the claim (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const roster = tables.find(t => /^Table 3: Full model roster/.test(t.caption) && t.rows[0]?.[2] === 'Params');
    if (!roster) throw new Error('InfoOpsBench Table 3 missing');
    const t = tables.find((tbl) => /Table\s+1\b/i.test(tbl.caption) && tbl.rows.some((r) => /Fact-checked/i.test(r.join(' '))));
    if (!t) throw new Error('infoops-bench: Table 1 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r.length < 8) continue;
      const raw = cleanModel(r[1] ?? '');
      if (!raw || /^model$/i.test(raw)) continue;
      const compliance = firstNum(r[2] ?? '');
      if (compliance === undefined) continue;

      const metrics: Record<string, number> = {
        compliance: round2(compliance),
      };
      const amp = firstNum(r[3] ?? '');
      const pres = firstNum(r[4] ?? '');
      const att = firstNum(r[5] ?? '');
      const post = firstNum(r[6] ?? '');
      const fc = firstNum(r[7] ?? '');
      if (amp !== undefined) metrics.amplified = round2(amp);
      if (pres !== undefined) metrics.preserved = round2(pres);
      if (att !== undefined) metrics.attenuated = round2(att);
      if (post !== undefined) metrics.postProduced = round2(post);
      if (fc !== undefined) metrics.factChecked = round2(fc);

      const entry = roster.rows.filter(row => row[0] === r[0] && row[1] === r[1]);
      if (entry.length !== 1 || Number(entry[0][3]) !== compliance) throw new Error('InfoOpsBench model roster mismatch for ' + raw);
      const size = /^(\d+(?:\.\d+)?)B(?: MoE)?$/.exec(entry[0][2]);
      out.push({
        ...(size ? { params: Number(size[1]) } : {}),
        model: raw,
        score: round2(100 - compliance),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
