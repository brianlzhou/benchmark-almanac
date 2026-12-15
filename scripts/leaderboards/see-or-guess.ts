import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.10400';
const SOURCE_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

function joinKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/llava-onevision-1\.5/g, 'llava-ov-1.5')
    .replace(/\bvision\b/g, 'vis.')
    .replace(/\s+/g, ' ')
    .trim();
}

const board: Leaderboard = {
  benchmark: 'see-or-guess',
  static: 'paper',
  url: SOURCE_URL,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Unweighted mean LLM-judged with-image accuracy (%) across the four generated question variants (Question-Guided, Subquestion-Guided, Multi-Signal, and Vision-Grounded) over 540 images from Table 3 of arXiv:2606.10400. Source base-question accuracy (Table 3) and no-image text-only average (Table 14) are in stats.',
  headline: 'Mean with-image accuracy across 4 phrasing-controlled question variants (Table 3)',
  parts: {
    questionGuided: { name: 'Question-Guided', unit: '%', better: 'higher', note: 'With-image accuracy on Question-Guided variant (Table 3)' },
    subquestionGuided: { name: 'Subquestion-Guided', unit: '%', better: 'higher', note: 'With-image accuracy on Subquestion-Guided variant (Table 3)' },
    multiSignal: { name: 'Multi-Signal', unit: '%', better: 'higher', note: 'With-image accuracy on Multi-Signal variant (Table 3)' },
    visionGrounded: { name: 'Vision-Grounded', unit: '%', better: 'higher', note: 'With-image accuracy on Vision-Grounded variant (Table 3)' },
  },
  stats: {
    baseQuestion: { name: 'Base Question', unit: '%', better: 'higher', note: 'With-image accuracy on original source questions (Table 3)' },
    noImageAvg: { name: 'No-image Avg', unit: '%', better: 'lower', note: 'Mean text-only accuracy without images across the 4 generated variants for open models (Table 14)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t3 = tables.find((t) => /Table\s*3\b/i.test(t.caption) && /with image/i.test(t.caption));
    if (!t3) throw new Error('see-or-guess: Table 3 not found');

    const t14 = tables.find((t) => /Table\s*14\b/i.test(t.caption) && /No-image/i.test(t.caption));
    const noImgMap = new Map<string, number>();
    if (t14) {
      for (const r of t14.rows.slice(1)) {
        const name = r[0]?.trim() ?? '';
        const vals = r.slice(2, 6).map((c) => firstNum(c));
        if (name && vals.length === 4 && vals.every((v) => v !== undefined)) {
          const ns = vals as number[];
          noImgMap.set(joinKey(name), round((ns[0] + ns[1] + ns[2] + ns[3]) / 4));
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(1)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const base = firstNum(r[1]);
      const qg = firstNum(r[2]);
      const sg = firstNum(r[3]);
      const ms = firstNum(r[4]);
      const vg = firstNum(r[5]);
      if (qg === undefined || sg === undefined || ms === undefined || vg === undefined) continue;

      const metrics: Record<string, number> = {
        questionGuided: round(qg),
        subquestionGuided: round(sg),
        multiSignal: round(ms),
        visionGrounded: round(vg),
      };
      if (base !== undefined) metrics.baseQuestion = round(base);
      const ni = noImgMap.get(joinKey(raw));
      if (ni !== undefined) metrics.noImageAvg = ni;

      const model = raw.replace(/^Llama-3\.2 11B Vision$/i, 'Llama 3.2 11B');
      rows.push({
        model: guardSnapshot(model),
        score: round((qg + sg + ms + vg) / 4),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
