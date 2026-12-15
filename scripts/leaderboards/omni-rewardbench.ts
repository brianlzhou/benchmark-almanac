import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
} from '../lib/boards/pb2-ax11-tables.ts';

const ARXIV = '2510.23451';

const TASK_KEYS = [
  't2t',
  'ti2t',
  'tv2t',
  'ta2t',
  't2i',
  't2v',
  't2a',
  't23d',
  'ti2i',
] as const;

export default {
  benchmark: 'omni-rewardbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Omni-RewardBench (arXiv:${ARXIV}, CC BY 4.0) HTML Tables 2 and 3.`,
  headline:
    'Overall preference agreement accuracy (%) with ties across all nine omni-modal tasks in Table 2 (restricted to full nine-task omni-modal systems evaluated on audio tasks, excluding vision-only subset rows), with per-task accuracies in parts and without-tie overall accuracy from Table 3 in stats.',
  aliases: {
    'Phi-4-Multimodal-Instruct': 'phi-4-multimodal',
  },
  parts: {
    t2t: { name: 'Text-to-Text (T2T)', group: 'Task' },
    ti2t: { name: 'Text-Image-to-Text (TI2T)', group: 'Task' },
    tv2t: { name: 'Text-Video-to-Text (TV2T)', group: 'Task' },
    ta2t: { name: 'Text-Audio-to-Text (TA2T)', group: 'Task' },
    t2i: { name: 'Text-to-Image (T2I)', group: 'Task' },
    t2v: { name: 'Text-to-Video (T2V)', group: 'Task' },
    t2a: { name: 'Text-to-Audio (T2A)', group: 'Task' },
    t23d: { name: 'Text-to-3D (T23D)', group: 'Task' },
    ti2i: { name: 'Text-Image-to-Image (TI2I)', group: 'Task' },
  },
  stats: {
    noTieOverall: { name: 'Overall Accuracy (Without Ties)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find(
      (x) => /Table\s*2\b/i.test(x.caption) && /Omni-RewardBench/i.test(x.caption) && /w\/\s*Tie/i.test(x.caption),
    );
    const t3 = tables.find(
      (x) => /Table\s*3\b/i.test(x.caption) && /Omni-RewardBench/i.test(x.caption) && /w\/o\s*Tie/i.test(x.caption),
    );
    if (!t2 || !t3) throw new Error('omni-rewardbench: Tables 2 and 3 not found');

    const noTieByModel = new Map<string, number>();
    for (const r of t3.rows.slice(1)) {
      const m = (r[0] ?? '').trim();
      const overall = firstNum(r[10]);
      if (m && overall !== undefined && !isRefRow(m)) noTieByModel.set(m, overall);
    }

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t2.rows.slice(1)) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-Source Models$/i.test(heading)) open = true;
        else if (/^Proprietary Models$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(Open-Source|Proprietary|Specialized)/i.test(raw)) continue;

      const metrics: Record<string, number> = {};
      let complete = true;
      for (let i = 0; i < TASK_KEYS.length; i++) {
        const v = firstNum(r[i + 1]);
        if (v === undefined) {
          complete = false;
          break;
        }
        metrics[TASK_KEYS[i]] = v;
      }
      // Exclude models that skip TA2T and T2A so 7-task visual subsets are never mixed with 9-task omni-modal evaluations.
      if (!complete) continue;

      const overall = firstNum(r[10]);
      if (overall === undefined) continue;
      const nt = noTieByModel.get(raw);
      if (nt !== undefined) metrics.noTieOverall = nt;

      // Section 4.1 notes GPT-4o is substituted with GPT-4o-Audio-Preview on TA2T and T2A tasks (a two-model composite).
      if (raw === 'GPT-4o') {
        rows.push({
          ...(open !== undefined ? { open } : {}),
          model: 'GPT-4o + GPT-4o-Audio-Preview',
          models: [guardSnapshot('GPT-4o'), 'GPT-4o-Audio-Preview'],
          score: overall,
          metrics,
        });
      } else {
        rows.push({
          ...(open !== undefined ? { open } : {}),
          model: guardSnapshot(raw),
          score: overall,
          metrics,
        });
      }
    }

    if (rows.length < 7) throw new Error(`omni-rewardbench: expected 7 full omni-modal rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
