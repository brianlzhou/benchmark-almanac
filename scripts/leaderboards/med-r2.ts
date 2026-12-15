import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, isRefRow } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.24492';

function mapModel(raw: string): { model: string; setting?: string } {
  const key = raw.trim().toLowerCase();
  if (key === 'gpt-5.2-thinking') return { model: 'GPT-5.2', setting: 'thinking' };
  if (key === 'gpt-4o') return { model: 'gpt-4o-2024-11-20' };
  if (key === 'intern3-vl3-8b') return { model: 'InternVL3.5-8B' };
  if (key === 'qwen3-vl-235b') return { model: 'Qwen3-VL-235B' };
  if (key === 'qwen2.5-vl-7b') return { model: 'Qwen2.5-VL-7B-Instruct' };
  if (key === 'medgemma-4b') return { model: 'MedGemma-4B' };
  return { model: raw.trim() };
}

const board: Leaderboard = {
  benchmark: 'med-r2',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 3 overall average accuracy (%) across Image Quality, Anatomy Level, Lesion Level, and Joint QA stages on Med-R2, with clinical report ROUGE-1 and BERTScore and artifact results from Tables 8 and 10.',
  parts: {
    artifactPositive: { name: 'Positive QA', group: 'Artifact recognition', unit: '%', better: 'higher' },
    artifactNeutral: { name: 'Neutral QA', group: 'Artifact recognition', unit: '%', better: 'higher' },
    artifactNegative: { name: 'Negative QA', group: 'Artifact recognition', unit: '%', better: 'higher' },
    imageQuality: { name: 'Image Quality', unit: '%', better: 'higher' },
    anatomy: { name: 'Anatomy Level', unit: '%', better: 'higher' },
    lesion: { name: 'Lesion Level', unit: '%', better: 'higher' },
    jointQa: { name: 'Joint QA', unit: '%', better: 'higher' },
  },
  stats: {
    artifactPositiveRouge1: { name: 'Artifact interference, positive QA ROUGE-1', unit: '%', better: 'higher' },
    artifactPositiveBertScore: { name: 'Artifact interference, positive QA BERTScore', unit: '%', better: 'higher' },
    artifactNegativeRouge1: { name: 'Artifact interference, negative QA ROUGE-1', unit: '%', better: 'higher' },
    artifactNegativeBertScore: { name: 'Artifact interference, negative QA BERTScore', unit: '%', better: 'higher' },
    reportRouge1: { name: 'Clinical Report ROUGE-1', unit: '%', better: 'higher' },
    reportBertScore: { name: 'Clinical Report BERTScore', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /^Table\s*3\b/i.test(t.caption.trim()));
    if (!t3) throw new Error('med-r2: Table 3 not found');

    const recognition = tables.find((t) => /^Table 8\b/.test(t.caption) && t.rows[0]?.[4] === 'Artifact Recognition');
    const interference = tables.find((t) => /^Table 10\b/.test(t.caption) && t.rows[0]?.[5] === 'Artifact Interference');
    if (!recognition || !interference) throw new Error('Med-R2 artifact columns missing');
    let open: boolean | undefined;
    const out: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (raw === 'Open Source') open = true;
      if (raw === 'Proprietary') open = false;
      if (raw === 'Medical Specific') open = undefined;
      if (!raw || isRefRow(raw) || /^(?:Medical\s+Specific|Open\s+Source|Proprietary)$/i.test(raw)) continue;
      const score = firstNum(r[5]);
      if (score === undefined) continue;

      const { model, setting } = mapModel(raw);
      const metrics: Record<string, number> = {};
      const iq = firstNum(r[1]);
      const an = firstNum(r[2]);
      const le = firstNum(r[3]);
      const jq = firstNum(r[4]);
      if (iq !== undefined) metrics.imageQuality = iq;
      if (an !== undefined) metrics.anatomy = an;
      if (le !== undefined) metrics.lesion = le;
      if (jq !== undefined) metrics.jointQa = jq;

      const repParts = (r[6] ?? '').split('/');
      const r1 = firstNum(repParts[0]);
      const bs = firstNum(repParts[1]);
      if (r1 !== undefined) metrics.reportRouge1 = r1;
      if (bs !== undefined) metrics.reportBertScore = bs;

      // Keep Table 3 averages unchanged. Only join identical names across the appendix and Table 3.
      const acc = recognition.rows.slice(2).find((row) => row[0] === raw);
      if (acc) {
        for (const [i, variant] of ['Positive', 'Neutral', 'Negative'].entries()) {
          const v = firstNum(acc[4 + i]);
          if (v !== undefined) metrics['artifact' + variant] = v;
        }
      }
      const rep = interference.rows.slice(2).find((row) => row[0] === raw);
      if (rep) {
        for (const [i, variant] of ['Positive', 'Negative'].entries()) {
          const pair = rep[5 + i].match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
          if (!pair) throw new Error('Med-R2 report value changed for ' + raw);
          metrics['artifact' + variant + 'Rouge1'] = Number(pair[1]);
          metrics['artifact' + variant + 'BertScore'] = Number(pair[2]);
        }
      }

      out.push({
        // Section 3.4 also describes a 235B open model. Leave its conflicting label unresolved.
        ...(open !== undefined && raw !== 'Qwen3-VL-235b' ? { open } : {}),
        model,
        ...(setting ? { setting } : {}),
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
