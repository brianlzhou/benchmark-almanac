import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1307.pdf';

const MODEL_MAP: Record<string, string> = {
  'LLaVA-OneVision': 'LLaVA-OneVision (size unspecified)',
  'MiniCPM-V-4.5-8B': 'MiniCPM-V 4.5',
  'Keye-1.5-8B': 'Keye-VL-1.5-8B',
  'InternVL3-9B': 'InternVL3-9B',
  'GLM-4.1V-9B-Thinking': 'GLM-4.1V-9B-Thinking',
  'Pixtral-12B': 'Pixtral 12B',
  'Ovis2-16B': 'Ovis2-16B',
  'Mistral-Small-3.1-24B-Instruct': 'Mistral Small 3.1',
  'Aria-25B': 'Aria',
  'Gemma3-27B': 'Gemma 3 27B',
  'Qwen2.5-VL-32B-Instruct': 'Qwen2.5-VL-32B-Instruct',
  'Ovis2-34B': 'Ovis2-34B',
  'InternVL3-38B': 'InternVL3-38B',
  'VL-Rethinker-72B': 'VL-Rethinker-72B',
  'Claude-Sonnet-4': 'Claude Sonnet 4',
  'Claude-Opus-4': 'Claude Opus 4',
  'GPT-5': 'GPT-5',
};

const board: Leaderboard = {
  benchmark: 'vlm-deflectionbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1307/',
  feed: FEED,
  terms: 'Table 4 from the VLM-DeflectionBench ACL 2026 paper (2026.acl-long.1307, ACL Anthology, CC BY 4.0).',
  headline: 'Realistic scenario answer accuracy (%) on VLM-DeflectionBench from Table 4 (gold evidence mixed with two distractors), with Parametric, Oracle, and Adversarial accuracy, deflection, and hallucination rates in stats.',
  stats: {
    parametricAcc: { name: 'Parametric Accuracy', unit: '%', better: 'higher' },
    oracleAcc: { name: 'Oracle Accuracy', unit: '%', better: 'higher' },
    adversarialAcc: { name: 'Adversarial Accuracy', unit: '%', better: 'higher' },
    realisticDefl: { name: 'Realistic Deflection Rate', unit: '%', better: 'lower' },
    realisticHall: { name: 'Realistic Hallucination Rate', unit: '%', better: 'lower' },
    adversarialDefl: { name: 'Adversarial Deflection Rate', unit: '%', better: 'higher' },
    adversarialHall: { name: 'Adversarial Hallucination Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Parametric\s+Oracle\s+Realistic\s+Adversarial/, /Table 4:\s*Performance of LVLMs/, 5000);
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-⋆*]+)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      // Note: ⋆ in Table 4 marks models selected for Section 5 gating analysis, not fine-tunes.
      const raw = cleanCell(m[1]).replace(/[⋆*]+$/g, '');
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round(Number(m[8]), 1),
        metrics: {
          parametricAcc: round(Number(m[2]), 1),
          oracleAcc: round(Number(m[5]), 1),
          realisticDefl: round(Number(m[9]), 1),
          realisticHall: round(Number(m[10]), 1),
          adversarialAcc: round(Number(m[11]), 1),
          adversarialDefl: round(Number(m[12]), 1),
          adversarialHall: round(Number(m[13]), 1),
        },
      });
    }

    if (rows.length < 19) throw new Error(`vlm-deflectionbench: expected 19 rows from Table 4, got ${rows.length}`);
    return rows;
  },
};

export default board;
