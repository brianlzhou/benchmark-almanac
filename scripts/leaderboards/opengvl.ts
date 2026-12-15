import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  parseAllHtmlTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.17321';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^gpt-4o$/i.test(s)) return guardSnapshot('GPT-4o');
  if (/^Gemini-2\.5-Pro$/i.test(s)) return guardSnapshot('Gemini 2.5 Pro');
  if (/^Gemini-2\.5-Flash-lite$/i.test(s)) return 'Gemini 2.5 Flash-Lite Preview 06-17';
  if (/^Kimi-VL-A3B$/i.test(s)) return 'Kimi-VL-A3B-Thinking-2506';
  return s;
}

export default {
  benchmark: 'opengvl',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from OpenGVL (arXiv:${ARXIV}, Tables 1–5), licensed under CC BY 4.0.`,
  parts: {
    hiddenTask1: { name: 'Hidden Task 1', group: 'Appendix tasks', unit: 'score', better: 'higher', note: 'Reported separately from the four-dataset headline.' },
    hiddenTask2: { name: 'Hidden Task 2', group: 'Appendix tasks', unit: 'score', better: 'higher', note: 'Reported separately from the four-dataset headline.' },
    nyuDoor: { name: 'NYU Door', group: 'Robotic Datasets', unit: 'score', better: 'higher' },
    berkeleyMvp: { name: 'Berkeley MVP', group: 'Robotic Datasets', unit: 'score', better: 'higher' },
    cmuStretch: { name: 'CMU Stretch', group: 'Robotic Datasets', unit: 'score', better: 'higher' },
    nyuFranka: { name: 'NYU Franka', group: 'Robotic Datasets', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean Value-Order Correlation (VOC, from -1 to 1, higher is better) across four robotic manipulation datasets (nyu_door, berkeley_mvp, cmu_stretch, nyu_franka) under 0-shot and 2-shot context conditioning from Table 1 of OpenGVL (arXiv:2509.17321). Sec. 3.1 specifies gemini-2.5-flash-lite-preview-06-17 and the Appendix specifies Kimi-VL-A3B-Thinking-2506. Undated GPT-4o and Gemini 2.5 Pro are guarded.',
  aliases: {
    'Gemma-3-4b-it': 'gemma-3-4b',
    'Gemma-3-12b-it': 'gemma-3-12b',
    'Gemma-3-27b-it': 'gemma-3-27b',
    'Kimi-VL-A3B-Thinking-2506': 'kimi-vl-a3b-thinking-2506',
    'GLM-4.1V-9B-Thinking': 'glm-4-1v-9b-thinking',
    'Qwen2.5-VL-3B-Instruct': 'qwen2-5-vl-3b',
    'Qwen2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-32B-Instruct': 'qwen2-5-vl-32b',
    'MiMo-VL-7B-RL-2508': 'mimo-vl-7b-rl-2508',
    'Cosmos-Reason1-7B': 'cosmos-reason1-7b',
    'Gemini 2.5 Flash-Lite Preview 06-17': 'gemini-2-5-flash-lite-jun-2025',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 1\b/i.test(tbl.caption) && /VOC scores/i.test(tbl.caption),
    );
    if (!t) throw new Error('opengvl: Table 1 not found');

    // Exact appendix checkpoint identifiers. Confirm all four VOC means per
    // setting against Table 1 before adding any per-dataset uncertainties.
    const labels = new Map([
      ['Gemma-3-4b-it', 'google/gemma-3-4b-it'],
      ['Gemma-3-12b-it', 'google/gemma-3-12b-it'],
      ['Gemma-3-27b-it', 'google/gemma-3-27b-it'],
      ['Kimi-VL-A3B', 'moonshotai/Kimi-VL-A3B-Thinking-2506'],
      ['GLM-4.1V-9B-Thinking', 'zai-org/GLM-4.1V-9B-Thinking'],
      ['Qwen2.5-VL-3B-Instruct', 'Qwen/Qwen2.5-VL-3B-Instruct'],
      ['Qwen2.5-VL-7B-Instruct', 'Qwen/Qwen2.5-VL-7B-Instruct'],
      ['Qwen2.5-VL-32B-Instruct', 'Qwen/Qwen2.5-VL-32B-Instruct'],
      ['MiMo-VL-7B-RL-2508', 'XiaomiMiMo/MiMo-VL-7B-RL-2508'],
      ['Cosmos-Reason1-7B', 'nvidia/Cosmos-Reason1-7B'],
      ['Gemini-2.5-Flash-lite', 'gemini-2.5-flash-lite'],
      ['Gemini-2.5-Pro', 'gemini-2.5-pro'],
    ]);
    const datasets = [
      ['lerobot/nyu_door_opening_surprising_effectiveness', 'nyuDoor'],
      ['lerobot/berkeley_mvp', 'berkeleyMvp'],
      ['lerobot/cmu_stretch', 'cmuStretch'],
      ['lerobot/nyu_franka_play_dataset', 'nyuFranka'],
      ['Hidden Task 1', 'hiddenTask1'],
      ['Hidden Task 2', 'hiddenTask2'],
    ] as const;
    const appendix = new Map<string, number[]>();
    for (const table of parseAllHtmlTables(html)) {
      if (table.rows[0]?.slice(0, 6).join('|') !== 'Model|Dataset|Ctx|VOC Mean|VOC Std|Std Err') continue;
      let name = '', dataset = '';
      for (const row of table.rows.slice(1)) {
        // Empty cells continue the preceding model or dataset in the appendix only.
        if (row[0]) { name = row[0]; dataset = ''; }
        if (row[1]) dataset = row[1];
        const key = [name, dataset, row[2]].join('|');
        const cells = row.slice(3, 6).map((v) => v.replace(/\s/g, ''));
        if (appendix.has(key) || cells.length !== 3 || cells.some((v) => !/^-?\d+\.\d+$/.test(v))) {
          throw new Error('opengvl: unexpected appendix row ' + key);
        }
        appendix.set(key, cells.map(Number));
      }
    }
    function detail(raw: string, shot: 0 | 2, means: number[]) {
      const m: Record<string, number> = {};
      const name = labels.get(raw);
      if (!name) return m;
      datasets.forEach(([dataset, key], i) => {
        const cells = appendix.get([name, dataset, shot].join('|'));
        if (!cells || (i < 4 && cells[0] !== means[i * 2 + (shot === 2 ? 1 : 0)])) {
          throw new Error('opengvl: check ' + [raw, dataset, shot].join('|'));
        }
        if (i >= 4) m[key] = cells[0];
        m[key + 'Std'] = cells[1];
        m[key + 'Stderr'] = cells[2];
      });
      return m;
    }
    let open: boolean | undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 10) continue;
      const raw = cleanLtxCell(r[0]);
      if (raw === 'Open-source models') open = true;
      if (raw === 'Closed-source models') open = false;
      const size = r[1]?.match(/^(\d+(?:\.\d+)?)B$/);
      const info = { open, ...(size ? { params: Number(size[1]) } : {}) };
      const nums = r.slice(2, 10).map(firstNum);
      if (!raw || nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const model = mapModel(raw);
      rows.push({
        model,
        setting: '0-shot',
        ...info,
        score: round((v[0] + v[2] + v[4] + v[6]) / 4, 4),
        metrics: {
          ...detail(raw, 0, v),
          nyuDoor: v[0],
          berkeleyMvp: v[2],
          cmuStretch: v[4],
          nyuFranka: v[6],
        },
      });
      rows.push({
        model,
        setting: '2-shot',
        ...info,
        score: round((v[1] + v[3] + v[5] + v[7]) / 4, 4),
        metrics: {
          ...detail(raw, 2, v),
          nyuDoor: v[1],
          berkeleyMvp: v[3],
          cmuStretch: v[5],
          nyuFranka: v[7],
        },
      });
    }
    if (rows.length !== 26) throw new Error(`opengvl: expected 26 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
