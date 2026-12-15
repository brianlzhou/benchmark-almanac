import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, guardSnapshot, round } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-emnlp.1738/';
const PDF_URL = 'https://aclanthology.org/2026.findings-emnlp.1738.pdf';

function normModel(raw: string): string {
  const s = raw.replace(/\s*\([^)]*\)\s*$/g, '').trim();
  const map: Record<string, string> = {
    'LLaVA-1.5-7B': 'LLaVA-1.5-7B',
    'LLaVA-OneVision-7B': 'LLaVA-OneVision-7B',
    'InternVL3.5-1B': 'InternVL3.5-1B',
    'InternVL3.5-8B': 'InternVL3.5-8B',
    'InternVL3.5-38B': 'InternVL3.5-38B',
    'Phi-4-Multimodal': 'Phi-4-Multimodal',
    'Qwen3-VL-2B': 'Qwen3-VL-2B (variant unspecified)',
    'Qwen3-VL-8B': 'Qwen3-VL-8B (variant unspecified)',
    'Qwen3-VL-32B': 'Qwen3-VL-32B (variant unspecified)',
    'GPT-5.4-Nano': 'GPT-5.4 nano',
    'GPT-5.4-Mini': 'GPT-5.4 mini',
    'GPT-5.4': 'GPT-5.4',
    'Claude-Haiku-4.5': 'Claude Haiku 4.5',
    'Claude-Sonnet-4.6': 'Claude Sonnet 4.6',
    'Claude-Opus-4.7': 'Claude Opus 4.7',
  };
  return map[s] ?? guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'vsysbench',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 1 and 2 from Findings of EMNLP 2026 (ACL Anthology, CC BY 4.0).',
  parts: {
    alignedJsr: { name: 'Aligned', group: 'Condition', note: 'Joint Satisfaction Rate (%) under aligned user instructions (Tables 1 and 2).' },
    misalignedJsr: { name: 'Misaligned', group: 'Condition', note: 'Joint Satisfaction Rate (%) under conflicting user instructions (Tables 1 and 2).' },
    format: { name: 'Format', group: 'Category', note: 'Mean of aligned and misaligned Joint Satisfaction Rate (%) on Format constraints (Table 2).' },
    style: { name: 'Style', group: 'Category', note: 'Mean of aligned and misaligned Joint Satisfaction Rate (%) on Style constraints (Table 2).' },
    background: { name: 'Background', group: 'Category', note: 'Mean of aligned and misaligned Joint Satisfaction Rate (%) on Background constraints (Table 2).' },
    content: { name: 'Content', group: 'Category', note: 'Mean of aligned and misaligned Joint Satisfaction Rate (%) on Content constraints (Table 2).' },
    visual: { name: 'Visual', group: 'Category', note: 'Mean of aligned and misaligned Joint Satisfaction Rate (%) on Visual constraints (Table 2).' },
  },
  stats: {
    csr: { name: 'Constraint Satisfaction Rate', unit: '%', better: 'higher', note: 'Total Constraint Satisfaction Rate across aligned and misaligned conditions (Table 1).' },
    taskAcc: { name: 'Task Accuracy', unit: '%', better: 'higher', note: 'Total Task Accuracy under system-message constraints (Table 1).' },
    ccs: { name: 'Cross-Constraint Sensitivity', unit: '%', better: 'lower', note: 'Total Cross-Constraint Sensitivity across constraints (Table 1).' },
    defaultTa: { name: 'Default Task Accuracy', unit: '%', better: 'higher', note: 'Baseline MMVet-v2 Task Accuracy with default system prompt (Table 1).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t1Sec = sliceBetween(text, /Default\s+Aligned\s+Misaligned\s+Total/i, /Table\s+1:\s+Evaluation results on VSysBench/i, 6000);
    const t2Sec = sliceBetween(text, /Format\s+Style\s+Background\s+Content\s+Visual\s+Total/i, /Table\s+2:\s+Joint Satisfaction Rate/i, 6000);

    // Parse Table 2 (12 numbers per row: 5 categories x [AL, MA] + Total [AL, MA])
    const t2Map = new Map<string, number[]>();
    for (const line of t2Sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9._-]+\s*\([^)]+\))\s+((?:\d+\.\d+\s+){11}\d+\.\d+)\s*$/);
      if (!m) continue;
      t2Map.set(normModel(m[1]), m[2].trim().split(/\s+/).map(Number));
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t1Sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9._-]+\s*\([^)]+\))\s+((?:\d+\.\d+\s+){12}\d+\.\d+)\s*$/);
      if (!m) continue;
      const model = normModel(m[1]);
      const n = m[2].trim().split(/\s+/).map(Number);
      // [defTA, alCSR, alTA, alCCS, alJSR, maCSR, maTA, maCCS, maJSR, totCSR, totTA, totCCS, totJSR]
      const cat = t2Map.get(model);
      const metrics: Record<string, number> = {
        alignedJsr: cat ? cat[10] : n[4],
        misalignedJsr: cat ? cat[11] : n[8],
        csr: n[9],
        taskAcc: n[10],
        ccs: n[11],
        defaultTa: n[0],
      };
      if (cat) {
        metrics.format = round((cat[0] + cat[1]) / 2, 2);
        metrics.style = round((cat[2] + cat[3]) / 2, 2);
        metrics.background = round((cat[4] + cat[5]) / 2, 2);
        metrics.content = round((cat[6] + cat[7]) / 2, 2);
        metrics.visual = round((cat[8] + cat[9]) / 2, 2);
      }
      rows.push({
        model,
        score: n[12],
        metrics,
      });
    }

    if (rows.length !== 16) {
      throw new Error(`vsysbench: expected 16 models in Table 1, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
