import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.10059';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^GPT-4o$/i.test(s)) return guardSnapshot('GPT-4o');
  if (/^XComposer2$/i.test(s)) return 'InternLM-XComposer2-VL-7B';
  if (/^XComposer2\.5$/i.test(s)) return 'InternLM-XComposer2.5-7B';
  if (/^DeepSeek-VL$/i.test(s)) return 'DeepSeek-VL-7B-Chat';
  if (/^MiniCPM-v2\.5$/i.test(s)) return 'MiniCPM-Llama3-V 2.5';
  if (/^MiniCPM-v2\.6$/i.test(s)) return 'MiniCPM-V-2_6';
  return s;
}

export default {
  benchmark: 'avi-math',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AVI-Math (arXiv:${ARXIV}, Table 7), licensed under CC BY 4.0.`,
  parts: {
    alg: { name: 'Algebra (ALG)', group: 'Math Subjects', unit: '%', better: 'higher' },
    ari: { name: 'Arithmetic (ARI)', group: 'Math Subjects', unit: '%', better: 'higher' },
    cnt: { name: 'Counting (CNT)', group: 'Math Subjects', unit: '%', better: 'higher' },
    geo: { name: 'Geometry (GEO)', group: 'Math Subjects', unit: '%', better: 'higher' },
    log: { name: 'Logic (LOG)', group: 'Math Subjects', unit: '%', better: 'higher' },
    sta: { name: 'Statistics (STA)', group: 'Math Subjects', unit: '%', better: 'higher' },
    aglLowAlt: { name: 'Low AGL', group: 'Altitude', unit: '%', better: 'higher' },
    aglMedAlt: { name: 'Medium AGL', group: 'Altitude', unit: '%', better: 'higher' },
    aglHighAlt: { name: 'High AGL', group: 'Altitude', unit: '%', better: 'higher' },
    pitch45: { name: 'Pitch 45 deg', group: 'Pitch Angle', unit: '%', better: 'higher' },
    pitch60: { name: 'Pitch 60 deg', group: 'Pitch Angle', unit: '%', better: 'higher' },
    pitch90: { name: 'Pitch 90 deg', group: 'Pitch Angle', unit: '%', better: 'higher' },
    freeForm: { name: 'Free-form (FRE)', group: 'Question Type', unit: '%', better: 'higher' },
    multiChoice: { name: 'Multiple-choice (CHO)', group: 'Question Type', unit: '%', better: 'higher' },
    trueFalse: { name: 'True/False (T/F)', group: 'Question Type', unit: '%', better: 'higher' },
  },
  headline:
    'Zero-shot average accuracy (AVG, %) across six mathematical reasoning subjects on 3,773 aerial vehicle image questions from Table 7 of AVI-Math (arXiv:2509.10059), excluding Random chance and Table 9 LoRA fine-tunes. Subject, altitude (AGL), pitch angle, and question-type breakdowns are in parts. Undated GPT-4o is guarded.',
  aliases: {
    GeoChat: 'geochat-7b',
    'InternLM-XComposer2-VL-7B': 'internlm-xcomposer2-vl-7b',
    'Qwen-VL-Chat': 'qwen-vl-chat',
    'LLaVA-v1.5-7B': 'llava-v1-5-7b',
    'InternLM-XComposer2.5-7B': 'internlm-xcomposer2-5-7b',
    'DeepSeek-VL-7B-Chat': 'deepseek-vl-7b-chat',
    'MiniCPM-Llama3-V 2.5': 'minicpm-llama3-v-2-5',
    'MiniCPM-V-2_6': 'minicpm-v-2-6',
    'InternVL2-8B': 'internvl2-8b',
    'InternVL3-8B': 'internvl3-8b',
    'Qwen2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
    'LLaVA-v1.5-13B': 'llava-v1-5-13b',
    'InternVL-Chat-V1.5': 'internvl-chat-v1-5',
    'Kimi-VL-A3B-Instruct': 'kimi-vl-a3b-instruct',
    'LLaVA-v1.6-34B': 'llava-v1-6-34b',
    'InternVL2-40B': 'internvl2-40b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 7\b/i.test(tbl.caption) && /Accuracy scores on the AVI-Math/i.test(tbl.caption),
    );
    if (!t) throw new Error('avi-math: Table 7 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 18) continue;
      const raw = cleanLtxCell(r[0]);
      if (!raw || /^Random chance$/i.test(raw)) continue;
      const nums = r.slice(2, 18).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      rows.push({
        model: mapModel(raw),
        score: v[0],
        metrics: {
          alg: v[1],
          ari: v[2],
          cnt: v[3],
          geo: v[4],
          log: v[5],
          sta: v[6],
          aglLowAlt: v[7],
          aglMedAlt: v[8],
          aglHighAlt: v[9],
          pitch45: v[10],
          pitch60: v[11],
          pitch90: v[12],
          freeForm: v[13],
          multiChoice: v[14],
          trueFalse: v[15],
        },
      });
    }
    if (rows.length !== 17) throw new Error(`avi-math: expected 17 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
