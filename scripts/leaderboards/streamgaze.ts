import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.01707';

const PART_KEYS = ['nfi', 'otp', 'sr', 'gsm', 'oiEasy', 'oiHard', 'oar', 'fap', 'gta', 'oaa'] as const;

export default {
  benchmark: 'streamgaze',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from StreamGaze (arXiv:${ARXIV}, CC BY 4.0) HTML Table 2.`,
  headline: 'StreamGaze overall accuracy (%) across all 10 past, present, and proactive gaze-guided streaming video tasks from Table 2 (reported proportions scaled to percent).',
  parts: {
    nfi: { name: 'Non-Fixated Object Identification (NFI)', group: 'Past' },
    otp: { name: 'Object Transition Prediction (OTP)', group: 'Past' },
    sr: { name: 'Scene Recall (SR)', group: 'Past' },
    gsm: { name: 'Gaze Sequence Matching (GSM)', group: 'Past' },
    oiEasy: { name: 'Object Identification Easy (OI-E)', group: 'Present' },
    oiHard: { name: 'Object Identification Hard (OI-H)', group: 'Present' },
    oar: { name: 'Object Attribute Recognition (OAR)', group: 'Present' },
    fap: { name: 'Future Action Prediction (FAP)', group: 'Present' },
    gta: { name: 'Gaze-Triggered Alert (GTA)', group: 'Proactive' },
    oaa: { name: 'Object Appearance Alert (OAA)', group: 'Proactive' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /StreamGaze tasks/i.test(x.caption));
    if (!t) throw new Error('streamgaze: Table 2 not found');

    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const overall = firstNum(r[13]);
      if (overall === undefined) continue;
      const params = (r[1] ?? '').trim();
      let model = raw;
      if (/^Qwen2\.5-VL$/i.test(model) && params) model = `Qwen2.5-VL-${params}`;
      else if (/^Qwen3-VL$/i.test(model) && params) model = `Qwen3-VL-${params}`;
      else if (/^InternVL3\.5$/i.test(model) && params) model = `InternVL3.5-${params}`;
      else if (/^MiniCPM-V$/i.test(model) && params) model = `MiniCPM-V (${params}, version unspecified)`;

      const metrics: Record<string, number> = {};
      for (let i = 0; i < PART_KEYS.length; i++) {
        const v = firstNum(r[3 + i]);
        if (v !== undefined) metrics[PART_KEYS[i]] = toPct(v);
      }
      rows.push({
        model: guardSnapshot(model),
        score: toPct(overall),
        metrics,
      });
    }
    if (rows.length < 20) throw new Error(`streamgaze: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
