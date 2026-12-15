import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.15839';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^GPT-4o$/i.test(s)) return guardSnapshot('GPT-4o');
  if (/^ChatGPT-4o-Latest$/i.test(s)) return guardSnapshot('ChatGPT-4o-Latest');
  if (/^Claude-3\.5-Sonnet$/i.test(s)) return guardSnapshot('Claude 3.5 Sonnet');
  if (/^Claude-4-Sonnet$/i.test(s)) return 'Claude Sonnet 4';
  if (/^Qwen-VL-Max$/i.test(s)) return guardSnapshot('Qwen-VL-Max');
  if (/^Gemini-2\.5-Flash$/i.test(s)) return guardSnapshot('Gemini 2.5 Flash');
  if (/^Gemini-2\.5-Pro$/i.test(s)) return guardSnapshot('Gemini 2.5 Pro');
  if (/^Mistral-Small-3\.2-24B$/i.test(s)) return 'Mistral Small 3.2';
  if (/^Gemma-3-27B-It$/i.test(s)) return 'Gemma-3-27B-IT';
  if (/^Llama-4-Scout-17B$/i.test(s)) return 'Llama 4 Scout';
  if (/^Llama-4-Maverick-17B$/i.test(s)) return 'Llama 4 Maverick';
  return s;
}

export default {
  benchmark: 'multi-physics',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Multi-Physics (arXiv:${ARXIV}, Table 3), licensed under CC BY 4.0.`,
  parts: {
    linearMotion: { name: 'Linear Motion (A)', group: 'Physics Subjects', unit: '%', better: 'higher' },
    interactions: { name: 'Interactions in Mechanics (B)', group: 'Physics Subjects', unit: '%', better: 'higher' },
    newtonsLaws: { name: 'Newton Laws of Motion (C)', group: 'Physics Subjects', unit: '%', better: 'higher' },
    curvilinearMotion: { name: 'Curvilinear Motion (D)', group: 'Physics Subjects', unit: '%', better: 'higher' },
    gravitation: { name: 'Universal Gravitation (E)', group: 'Physics Subjects', unit: '%', better: 'higher' },
    mechanicalEnergy: { name: 'Mechanical Energy (F)', group: 'Physics Subjects', unit: '%', better: 'higher' },
    electrostaticField: { name: 'Electrostatic Field (G)', group: 'Physics Subjects', unit: '%', better: 'higher' },
    electricCurrent: { name: 'Constant Electric Current (H)', group: 'Physics Subjects', unit: '%', better: 'higher' },
    magneticField: { name: 'Magnetic Field (I)', group: 'Physics Subjects', unit: '%', better: 'higher' },
    electromagneticInduction: { name: 'Electromagnetic Induction (J)', group: 'Physics Subjects', unit: '%', better: 'higher' },
    alternatingCurrent: { name: 'Alternating Current (K)', group: 'Physics Subjects', unit: '%', better: 'higher' },
  },
  stats: {
    asa: { name: 'Average Step Accuracy (ASA)', unit: '%', better: 'higher' },
    asc: { name: 'Average Step Count (ASC)', unit: 'count', better: 'lower' },
  },
  headline:
    'Overall multimodal accuracy (ACC All, %) across 1,412 high-school physics problems with images (excluding the blind w/o images ablation) from Table 3 of Multi-Physics (arXiv:2509.15839), with 11 physics subject accuracies in parts and Average Step Accuracy (ASA) and Average Step Count (ASC) in stats. Undated GPT-4o, ChatGPT-4o-Latest, Claude 3.5 Sonnet, Qwen-VL-Max, and Gemini 2.5 checkpoints are guarded.',
  aliases: {
    'GPT-4.1': 'gpt-4-1',
    'Claude Sonnet 4': 'claude-sonnet-4',
    'o4-mini': 'o4-mini',
    'Mistral Small 3.2': 'mistral-small-3-2',
    'Gemma-3-27B-IT': 'gemma-3-27b',
    'InternVL3-14B': 'internvl3-14b',
    'Llama 4 Scout': 'llama-4-scout',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'GLM-4.1V-9B-Thinking': 'glm-4-1v-9b-thinking',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'Llama 4 Maverick': 'llama-4-maverick',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 3\b/i.test(tbl.caption) && /Multi-Physics/i.test(tbl.caption),
    );
    if (!t) throw new Error('multi-physics: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let inWithImages = false;
    for (const r of t.rows.slice(2)) {
      const label = cleanLtxCell(r[0]);
      if (!label) continue;
      if (/^w\/\s*images$/i.test(label)) { inWithImages = true; continue; }
      if (/^w\/o\s*images$/i.test(label)) break;
      if (!inWithImages || r.length < 25) continue;

      const accs = r.slice(1, 13).map(firstNum);
      const asaAscParts = cleanLtxCell(r[24]).split('/');
      const asa = firstNum(asaAscParts[0]);
      const asc = firstNum(asaAscParts[1]);
      if (accs.some((x) => x === undefined) || asa === undefined || asc === undefined) continue;
      const v = accs as number[];
      rows.push({
        model: mapModel(label),
        score: v[11],
        metrics: {
          linearMotion: v[0],
          interactions: v[1],
          newtonsLaws: v[2],
          curvilinearMotion: v[3],
          gravitation: v[4],
          mechanicalEnergy: v[5],
          electrostaticField: v[6],
          electricCurrent: v[7],
          magneticField: v[8],
          electromagneticInduction: v[9],
          alternatingCurrent: v[10],
          asa,
          asc,
        },
      });
    }
    if (rows.length !== 20) throw new Error(`multi-physics: expected 20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
