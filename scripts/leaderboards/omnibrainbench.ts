import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2511.00846';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^Qwen3-VL-(4B|8B|30B)$/i.test(s)) return `${s} (variant unspecified)`;
  if (/^Claude-4\.5-Sonnet$/i.test(s)) return 'Claude Sonnet 4.5';
  if (/^Deepseek-V3\.1$/i.test(s)) return 'DeepSeek-V3.1';
  if (/^Llava-Med-7B$/i.test(s)) return 'LLaVA-Med';
  if (/^MedGemma-4B$/i.test(s)) return 'MedGemma-4B';
  return guardSnapshot(s);
}

export default {
  benchmark: 'omnibrainbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from OmniBrainBench (arXiv:${ARXIV}, Table 2), licensed under CC BY 4.0.`,
  parts: {
    aia: { name: 'Anatomical & Imaging Assessment (AIA)', group: 'Clinical Phases', unit: '%', better: 'higher' },
    lil: { name: 'Lesion Identification & Localization (LIL)', group: 'Clinical Phases', unit: '%', better: 'higher' },
    dscr: { name: 'Disease Screening & Clinical Reasoning (DSCR)', group: 'Clinical Phases', unit: '%', better: 'higher' },
    pjrf: { name: 'Pathology Judgment & Risk Forecasting (PJRF)', group: 'Clinical Phases', unit: '%', better: 'higher' },
    tcm: { name: 'Treatment & Clinical Management (TCM)', group: 'Clinical Phases', unit: '%', better: 'higher' },
  },
  headline:
    'Overall closed-ended VQA accuracy (%) across 15 subtasks spanning five clinical brain-imaging phases in Table 2 of OmniBrainBench (arXiv:2511.00846), with unweighted phase averages (AIA, LIL, DSCR, PJRF, TCM) in parts. Higher is better. The Physician human reference row is excluded, and undated GPT-4o, Gemini-2.5-Pro, and bare Qwen3-VL checkpoints are guarded.',
  aliases: {
    'Janus-Pro-7B': 'janus-pro-7b',
    'InternVL3-8B': 'internvl3-8b',
    'InternVL3-9B': 'internvl3-9b',
    'InternVL3-14B': 'internvl3-14b',
    'InternVL3-38B': 'internvl3-38b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'LLaVA-Med': 'llava-med',
    'DeepSeek-V3.1': 'deepseek-v3-1',
    'Grok-4': 'grok-4',
    'GPT-5': 'gpt-5',
    'GPT-5-mini': 'gpt-5-mini',
    'Claude Sonnet 4.5': 'claude-sonnet-4-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) =>
        /Table 2\b/i.test(tbl.caption) &&
        tbl.rows.some((r) => /Janus-Pro-7B/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('omnibrainbench: Table 2 not found');

    let open: boolean | undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = cleanLtxCell(r[0] ?? '');
      if (raw === 'Open-Source General-Purpose MLLMs' || raw === 'Open-Source Medical MLLMs' || raw === 'Proprietary MLLMs') {
        open = raw !== 'Proprietary MLLMs';
        continue;
      }
      if (
        !raw ||
        isRefRow(raw) ||
        /^Physician$/i.test(raw)
      ) {
        continue;
      }
      const vals = r.slice(1, 17).map(firstNum);
      if (vals.some((v) => v === undefined)) continue;
      const n = vals as number[];
      if (open === undefined) throw new Error('omnibrainbench: missing Table 2 model group');
      rows.push({
        model: mapModel(raw),
        open,
        score: n[15],
        metrics: {
          aia: round((n[0] + n[1] + n[2]) / 3, 2),
          lil: round((n[3] + n[4] + n[5]) / 3, 2),
          dscr: round((n[6] + n[7]) / 2, 2),
          pjrf: round((n[8] + n[9] + n[10] + n[11]) / 4, 2),
          tcm: round((n[12] + n[13] + n[14]) / 3, 2),
        },
      });
    }
    if (rows.length !== 24) throw new Error(`omnibrainbench: expected 24 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
