import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.1415.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2507.09491';

export default {
  benchmark: 'glimpse',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from GLIMPSE (ACL Anthology 2025.emnlp-main.1415, Table 1), licensed under CC BY 4.0.',
  parts: {
    ta: { name: 'Trajectory Analysis', group: 'Task', unit: '%', better: 'higher' },
    tr: { name: 'Temporal Reasoning', group: 'Task', unit: '%', better: 'higher' },
    qe: { name: 'Quantitative Estimation', group: 'Task', unit: '%', better: 'higher' },
    er: { name: 'Event Recognition', group: 'Task', unit: '%', better: 'higher' },
    rei: { name: 'Reverse Event Inference', group: 'Task', unit: '%', better: 'higher' },
    sca: { name: 'Scene Context Awareness', group: 'Task', unit: '%', better: 'higher' },
    ve: { name: 'Velocity Estimation', group: 'Task', unit: '%', better: 'higher' },
    cd: { name: 'Cinematic Dynamics', group: 'Task', unit: '%', better: 'higher' },
    faa: { name: 'Forensic Authenticity Analysis', group: 'Task', unit: '%', better: 'higher' },
    re: { name: 'Robotics Estimation', group: 'Task', unit: '%', better: 'higher' },
    moi: { name: 'Multi-Object Interaction', group: 'Task', unit: '%', better: 'higher' },
  },
  headline:
    'Average accuracy (%) across all 11 vision-centric video reasoning categories in Table 1 of the GLIMPSE paper (ACL Anthology 2025.emnlp-main.1415), excluding Random and Human Expert rows. Undated GPT-4o, Gemini 1.5 Flash, and Gemini 1.5 Pro checkpoints are guarded.',
  aliases: {
    'mPLUG-OWL2 (7B)': 'mplug-owl2-llama2-7b',
    'Qwen-VL-Chat (7B)': 'qwen-vl-chat',
    'LLAVA-1.5 (7B)': 'llava-v1-5-7b',
    'Video-LLaMA2 (7B)': 'videollama2-7b',
    'Qwen2-VL (7B)': 'qwen2-vl-7b-instruct',
    o3: 'o3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Models\s+TA\s+TR\s+QE\s+ER\s+REI\s+SCA/i,
      /Table 1:\s*The overall performance of representative LVLMs/i,
      5000,
    );
    const rows: LeaderboardRow[] = [];
    let setting: string | undefined;
    for (const line of sec.split(/\r?\n/)) {
      if (/Open-source Image LVLMs/i.test(line)) {
        setting = 'single frame';
        continue;
      }
      if (/Open-source Video LVLMs/i.test(line)) {
        setting = 'default frames';
        continue;
      }
      if (/Closed-source LVLMs/i.test(line)) {
        setting = 'fixed interval (16 frames)';
        continue;
      }
      if (/Human Performance/i.test(line)) {
        setting = undefined;
        continue;
      }
      const m = line.match(
        /^\s*(.+?)\s{2,}((?:\d+\.\d+\s+){11}\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (/^(?:Random|Human|Models)/i.test(rawName)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      const [ta, tr, qe, er, rei, sca, ve, cd, faa, re, moi, avg] = nums;
      const model = /^GPT-o3$/i.test(rawName) ? 'o3' : guardSnapshot(rawName);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: avg,
        metrics: { ta, tr, qe, er, rei, sca, ve, cd, faa, re, moi },
      });
    }
    if (rows.length !== 13) throw new Error(`glimpse: expected 13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
