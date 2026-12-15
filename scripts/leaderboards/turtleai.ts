// TURTLEAI evaluates vision-language models on 823 Turtle Graphics visual programming tasks across
// DSReal (real student exercises), DSCraft (hand-drawn), and DSSyn (synthetic), aggregated as
// TURTLEAI-DS. Table 1 reports symbolic and embedding-based success rates; Table 9 gives exact model versions.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.334.pdf';

function mapModel(rawName: string, size: string): { model: string; setting?: string } {
  const s = cleanCell(rawName).replace(/\s+/g, ' ').trim();
  const sz = size.trim();
  if (s === 'o3') return { model: 'o3-2025-04-16', setting: 'medium' };
  if (s === 'o4-mini') return { model: 'o4-mini-2025-04-16', setting: 'medium' };
  if (/^GPT-5\s*\(medium\)$/i.test(s)) return { model: 'gpt-5-2025-08-07', setting: 'medium' };
  if (s === 'GPT-4o') return { model: 'GPT-4o (Nov 2024)' };
  if (s === 'GPT-4V') return { model: 'gpt-4-turbo-2024-04-09' };
  if (s === 'Pixtral-Large') return { model: 'Pixtral-Large' };
  if (s === 'Llava-OneVision' && sz === '72B') return { model: 'LLaVA-OneVision-72B' };
  if (s === 'Llava-OneVision' && sz === '7B') return { model: 'LLaVA-OneVision-7B' };
  if (s === 'InternVL3' && sz === '78B') return { model: 'InternVL3-78B' };
  if (s === 'Molmo' && sz === '72B') return { model: 'Molmo-72B-0924' };
  if (s === 'Molmo' && sz === '7B') return { model: 'Molmo-7B-D-0924' };
  if (s === 'NVLM-1.0-D') return { model: 'NVLM-D-72B' };
  if (s === 'Qwen2.5-VL' && sz === '72B') return { model: 'Qwen2.5-VL-72B-Instruct' };
  if (s === 'Qwen2-VL' && sz === '72B') return { model: 'Qwen2-VL-72B-Instruct' };
  if (s === 'Qwen2-VL' && sz === '7B') return { model: 'Qwen2-VL-7B-Instruct' };
  if (s === 'Qwen3-VL' && sz === '30B') return { model: 'Qwen3-VL-30B-A3B-Instruct' };
  if (s === 'Pixtral' && sz === '12B') return { model: 'Pixtral-12B' };
  if (s === 'GLM-4V' && sz === '9B') return { model: 'GLM-4V-9B' };
  // Fine-tuned models on TURTLEAI-Train: preserve suffix so they never credit stock base models
  if (/^Qwen2-VL-T\s*URTLE$/i.test(s)) return { model: `Qwen2-VL-${sz}-Instruct (TURTLE fine-tuned)` };
  if (/^Pixtral-T\s*URTLE$/i.test(s)) return { model: `Pixtral-${sz} (TURTLE fine-tuned)` };
  return { model: guardSnapshot(sz && sz !== '-' ? `${s}-${sz}` : s) };
}

const board: Leaderboard = {
  benchmark: 'turtleai',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.334/',
  feed: FEED,
  terms: 'Tables 1 and 9 from the TURTLEAI ACL 2026 Findings paper (ACL Anthology, CC BY 4.0).',
  parts: {
    dsReal: { name: 'TURTLEAI-DSReal', unit: '%', better: 'higher', note: 'Symbolic success rate on real-world grades 3-6 Turtle Graphics tasks.' },
    dsCraft: { name: 'TURTLEAI-DSCraft', unit: '%', better: 'higher', note: 'Symbolic success rate on hand-drawn out-of-distribution tasks.' },
    dsSyn: { name: 'TURTLEAI-DSSyn', unit: '%', better: 'higher', note: 'Symbolic success rate on synthetic Turtle Graphics tasks.' },
  },
  stats: {
    emb: { name: 'Overall embedding success', unit: '%', better: 'higher', note: 'Embedding-based comparison success rate on the full 823-task TURTLEAI-DS set.' },
    dsRealEmb: { name: 'DSReal embedding success', unit: '%', better: 'higher' },
    dsCraftEmb: { name: 'DSCraft embedding success', unit: '%', better: 'higher' },
    dsSynEmb: { name: 'DSSyn embedding success', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const section = sliceBetween(
      text,
      /T URTLE AI-DSReal\s+T URTLE AI-DSCraft\s+T URTLE AI-DSSyn\s+T URTLE AI-DS/,
      /Table 1:\s*Performance comparison of VLMs/,
      4000,
    );

    const rows: LeaderboardRow[] = [];
    for (const line of section.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ()]+?)\s+(-|\d+B)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const { model, setting } = mapModel(m[1], m[2]);
      const [dsReal, dsRealEmb, dsCraft, dsCraftEmb, dsSyn, dsSynEmb, dsSym, dsEmb] = m.slice(3).map((x) => round(Number(x), 2));
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: dsSym,
        metrics: { dsReal, dsCraft, dsSyn, emb: dsEmb, dsRealEmb, dsCraftEmb, dsSynEmb },
      });
    }

    if (rows.length < 21) throw new Error(`TURTLEAI: expected 21 rows in Table 1, got ${rows.length}`);
    return rows;
  },
};

export default board;
