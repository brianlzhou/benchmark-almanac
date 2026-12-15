import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-acl.78.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2406.19237';

export default {
  benchmark: 'flowvqa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from FlowVQA (ACL Anthology 2024.findings-acl.78, Table 6), licensed under CC BY 4.0.',
  parts: {
    t1: { name: 'Fact Retrieval (T1)', group: 'Question Type', unit: '%', better: 'higher' },
    t2: { name: 'Applied Scenario (T2)', group: 'Question Type', unit: '%', better: 'higher' },
    t3: { name: 'Flow-Referential (T3)', group: 'Question Type', unit: '%', better: 'higher' },
    t4: { name: 'Topological (T4)', group: 'Question Type', unit: '%', better: 'higher' },
    wiki: { name: 'WikiHow', group: 'Source', unit: '%', better: 'higher' },
    instruct: { name: 'Instructables', group: 'Source', unit: '%', better: 'higher' },
    code: { name: 'FloCo Code', group: 'Source', unit: '%', better: 'higher' },
    zeroShot: { name: 'Zero-Shot Overall', group: 'Strategy', unit: '%', better: 'higher' },
    fewShotCotd: { name: 'Few-Shot CoT Directives Overall', group: 'Strategy', unit: '%', better: 'higher' },
  },
  headline:
    'Zero-Shot Chain-of-Thought majority-vote accuracy (%) across all FlowVQA test questions in Table 6 of the FlowVQA paper (ACL 2024 Findings), the canonical full-coverage strategy evaluated on all six models, with Zero-Shot and Few-Shot CoT Directives totals in parts. Higher is better.',
  aliases: {
    'GPT-4V': 'gpt-4v',
    'Gemini-Pro-V': 'gemini-1-0-pro-vision',
    'CogAgent-VQA': 'cogagent-18b',
    'InternLM-X-Comp.2': 'internlm-xcomposer2-vl-7b',
    'Qwen-VL-chat': 'qwen-vl-chat',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model\s+Strategy\s+MVTotal/i, /Table 6:/i, 4000);
    interface StratRow {
      modelHint: string;
      strategy: string;
      nums: number[];
    }
    const rawRows: StratRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.*?)\s*(Zero-Shot COT|Zero-Shot|Few-Shot COTD)\s+([\d.#*\s]+?)\s*$/,
      );
      if (!m) continue;
      const nums = m[3]
        .trim()
        .split(/\s+/)
        .map((t) => Number(t.replace(/[*#]+$/g, '')))
        .filter((v) => Number.isFinite(v));
      if (nums.length !== 8) continue;
      rawRows.push({ modelHint: m[1].trim(), strategy: m[2].trim(), nums });
    }
    // Five models have 3 rows (Zero-Shot, Zero-Shot COT, Few-Shot COTD) with model name on the middle row;
    // Qwen-VL-chat FT has 2 rows (Zero-Shot, Zero-Shot COT) with model name on the first row.
    if (rawRows.length !== 17) throw new Error(`flowvqa: expected 17 strategy rows, got ${rawRows.length}`);
    const groups: StratRow[][] = [
      rawRows.slice(0, 3),
      rawRows.slice(3, 6),
      rawRows.slice(6, 9),
      rawRows.slice(9, 12),
      rawRows.slice(12, 15),
      rawRows.slice(15, 17),
    ];
    const rows: LeaderboardRow[] = groups.map((g) => {
      const nameRaw = g.map((x) => x.modelHint).find((s) => s.length > 0) ?? '';
      const cleanName = /^Qwen-VL-chat FT$/i.test(nameRaw) ? 'Qwen-VL-Chat +SFT' : guardSnapshot(nameRaw);
      const zs = g.find((x) => x.strategy === 'Zero-Shot');
      const cot = g.find((x) => x.strategy === 'Zero-Shot COT');
      const fs = g.find((x) => x.strategy === 'Few-Shot COTD');
      if (!cot) throw new Error(`flowvqa: missing Zero-Shot COT row for ${nameRaw}`);
      const [mvTotal, t1, t2, t3, t4, wiki, instruct, code] = cot.nums;
      const metrics: Record<string, number> = { t1, t2, t3, t4, wiki, instruct, code };
      if (zs) metrics.zeroShot = zs.nums[0];
      if (fs) metrics.fewShotCotd = fs.nums[0];
      return { model: cleanName, score: mvTotal, metrics };
    });
    return rows;
  },
} satisfies Leaderboard;
