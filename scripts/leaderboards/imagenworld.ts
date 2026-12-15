import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.27862';

const TASK_MAP: Record<string, string> = {
  'Text-guided Image Generation (TIG)': 'tig',
  'Text-guided Image Editing (TIE)': 'tie',
  'Single Reference Image Generation (SRIG)': 'srig',
  'Single Reference Image Editing (SRIE)': 'srie',
  'Multiple Reference Image Generation (MRIG)': 'mrig',
  'Multiple Reference Image Editing (MRIE)': 'mrie',
};

function leadPct(cell: string): number | undefined {
  const s = cleanText(cell).split('±')[0]?.trim() || '';
  const v = num(s);
  return v != null ? Math.round(v * 10000) / 100 : undefined;
}

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (/^Gemini[- ]2\.0[- ]Flash$/i.test(s)) return 'Gemini 2.0 Flash Image Generation (snapshot unspecified)';
  if (/^Step1xEdit$/i.test(s)) return 'Step1X-Edit';
  if (/^Janus Pro$/i.test(s)) return 'Janus Pro (size unspecified)';
  return s;
}

const board: Leaderboard = {
  benchmark: 'imagenworld',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Human-annotated and VLM-evaluated overall scores across all six image generation and editing tasks (Table 3) in ImagenWorld (arXiv:2603.27862, CC BY 4.0).',
  headline: 'Mean human-annotated overall quality score (%) across all six core tasks (TIG, TIE, SRIG, SRIE, MRIG, and MRIE) for unified models evaluated on the full benchmark.',
  parts: {
    tig: { name: 'Text-to-Image (TIG)', unit: '%', better: 'higher', note: 'Human-annotated overall quality score (%) on Text-guided Image Generation (Table 3).' },
    tie: { name: 'Text-guided Editing (TIE)', unit: '%', better: 'higher', note: 'Human-annotated overall quality score (%) on Text-guided Image Editing (Table 3).' },
    srig: { name: 'Single-Ref Gen (SRIG)', unit: '%', better: 'higher', note: 'Human-annotated overall quality score (%) on Single Reference Image Generation (Table 3).' },
    srie: { name: 'Single-Ref Edit (SRIE)', unit: '%', better: 'higher', note: 'Human-annotated overall quality score (%) on Single Reference Image Editing (Table 3).' },
    mrig: { name: 'Multi-Ref Gen (MRIG)', unit: '%', better: 'higher', note: 'Human-annotated overall quality score (%) on Multiple Reference Image Generation (Table 3).' },
    mrie: { name: 'Multi-Ref Edit (MRIE)', unit: '%', better: 'higher', note: 'Human-annotated overall quality score (%) on Multiple Reference Image Editing (Table 3).' },
  },
  stats: {
    promptRelevance: { name: 'Prompt Relevance', unit: '%', better: 'higher', note: 'Mean human-annotated prompt relevance (%) across all six tasks (Table 3).' },
    aestheticQuality: { name: 'Aesthetic Quality', unit: '%', better: 'higher', note: 'Mean human-annotated aesthetic quality (%) across all six tasks (Table 3).' },
    contentCoherence: { name: 'Content Coherence', unit: '%', better: 'higher', note: 'Mean human-annotated content coherence (%) across all six tasks (Table 3).' },
    artifacts: { name: 'Artifact-Free Score', unit: '%', better: 'higher', note: 'Mean human-annotated artifact-free score (%) across all six tasks (Table 3).' },
    vlmOverall: { name: 'VLM Overall', unit: '%', better: 'higher', note: 'Mean automated VLM-predicted overall quality score (%) across all six tasks (Table 3).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t3 = findTable(html, /Table\s+3\s*:.*All evaluated models across six core tasks/i);

    const byModel = new Map<string, {
      tasks: Record<string, number>;
      pr: number[];
      aq: number[];
      cc: number[];
      art: number[];
      vlm: number[];
    }>();

    let task = '';
    for (const r of t3.rows) {
      const joined = cleanText(r.join(' '));
      let matchedTask = false;
      for (const [label, slug] of Object.entries(TASK_MAP)) {
        if (joined.includes(label)) {
          task = slug;
          matchedTask = true;
          break;
        }
      }
      if (matchedTask || !task || r.length < 7) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^Model$/i.test(raw)) continue;
      const humanOverall = leadPct(r[5]);
      if (humanOverall == null) continue;
      const model = normModel(raw);
      const cur = byModel.get(model) ?? { tasks: {}, pr: [], aq: [], cc: [], art: [], vlm: [] };
      cur.tasks[task] = humanOverall;
      const pr = leadPct(r[1]); if (pr != null) cur.pr.push(pr);
      const aq = leadPct(r[2]); if (aq != null) cur.aq.push(aq);
      const cc = leadPct(r[3]); if (cc != null) cur.cc.push(cc);
      const art = leadPct(r[4]); if (art != null) cur.art.push(art);
      const vlm = leadPct(r[6]); if (vlm != null) cur.vlm.push(vlm);
      byModel.set(model, cur);
    }

    const avg = (xs: number[]) => Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) / 100;
    const entries: LeaderboardRow[] = [];
    for (const [model, d] of byModel) {
      const vals = Object.values(d.tasks);
      if (vals.length !== 6) continue;
      const metrics: Record<string, number> = { ...d.tasks };
      if (d.pr.length === 6) metrics.promptRelevance = avg(d.pr);
      if (d.aq.length === 6) metrics.aestheticQuality = avg(d.aq);
      if (d.cc.length === 6) metrics.contentCoherence = avg(d.cc);
      if (d.art.length === 6) metrics.artifacts = avg(d.art);
      if (d.vlm.length === 6) metrics.vlmOverall = avg(d.vlm);
      entries.push({ model, score: avg(vals), metrics });
    }
    return entries;
  },
};

export default board;
