import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.11252';

// Paper Tables VI-IX list "Qwen3 235B A22B (2507)" without specifying Instruct vs Thinking,
// and bare "Qwen3-30B-A3B" without specifying Apr-2025 vs Jul-2025-2507.
const MODEL_MAP: Record<string, string> = {
  'Qwen3 235B A22B (2507)': 'Qwen3-235B-A22B-2507 (variant unspecified)',
  'Qwen3-30B-A3B': 'Qwen3-30B-A3B (version unspecified)',
  'DeepSeek Chat V3 (0324)': 'DeepSeek-V3-0324',
  'InternVL3 78B': 'InternVL3-78B',
  'Qwen 2.5 7B Instruct': 'Qwen2.5-7B-Instruct',
  'Olmo 2 32B Instruct': 'OLMo-2-0325-32B-Instruct',
  'ERNIE 4.5 300B A47B': 'ERNIE-4.5-300B-A47B',
  'Phi 4 Reasoning Plus': 'Phi-4-reasoning-plus',
  'LFM 2 2.6B': 'LFM2-2.6B',
  'Llama-4-scout': 'Llama-4-Scout',
  'Claude-haiku-4.5': 'Claude Haiku 4.5',
  'Qwen3 VL 8B Instruct': 'Qwen3-VL-8B-Instruct',
};

export default {
  benchmark: 'uavbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from UAVBench (arXiv:${ARXIV}) HTML Tables VI to IX, licensed under CC BY 4.0.`,
  headline: 'Unweighted mean MCQ accuracy (%) across all 10 UAV cognitive and ethical reasoning styles from Tables VI through IX, with per-style accuracies in parts.',
  parts: {
    aerodynamicsPhysics: { name: 'Aerodynamics & Physics', group: 'Perception & Physical World' },
    envSensorFusion: { name: 'Environmental & Sensor Fusion', group: 'Perception & Physical World' },
    navigationPath: { name: 'Navigation & Path Planning', group: 'Planning & Coordination' },
    multiAgentCoord: { name: 'Multi-Agent Coordination', group: 'Planning & Coordination' },
    energyResource: { name: 'Energy & Resource', group: 'Planning & Coordination' },
    policyCompliance: { name: 'Policy & Compliance', group: 'Governance & Security' },
    ethicalSafety: { name: 'Ethical & Safety-Critical', group: 'Governance & Security' },
    cyberPhysicalSec: { name: 'Cyber-Physical Security', group: 'Governance & Security' },
    comparativeSystem: { name: 'Comparative System', group: 'Systems & Integration' },
    hybridIntegrated: { name: 'Hybrid Integrated', group: 'Systems & Integration' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t6 = tables.find((x) => /TABLE VI\b/i.test(x.caption) && /Perception/i.test(x.caption));
    const t7 = tables.find((x) => /TABLE VII\b/i.test(x.caption) && /Planning/i.test(x.caption));
    const t8 = tables.find((x) => /TABLE VIII\b/i.test(x.caption) && /Governance/i.test(x.caption));
    const t9 = tables.find((x) => /TABLE IX\b/i.test(x.caption) && /Systems/i.test(x.caption));
    if (!t6 || !t7 || !t8 || !t9) throw new Error('uavbench: missing one or more of Tables VI-IX');

    const byModel = new Map<string, Record<string, number>>();
    const licenseByModel = new Map<string, string>();
    const ingest = (rows: string[][], cols: [string, number][]) => {
      if (rows[0][3] !== 'License') throw new Error('uavbench: missing License column');
      for (const r of rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const m = guardSnapshot(MODEL_MAP[raw] ?? raw);
        const license = r[3];
        if (!['Open', 'Proprietary'].includes(license) || (licenseByModel.has(m) && licenseByModel.get(m) !== license))
          throw new Error('uavbench: ambiguous license for ' + m);
        licenseByModel.set(m, license);
        const rec = byModel.get(m) ?? {};
        for (const [k, idx] of cols) {
          const v = firstNum(r[idx]);
          if (v !== undefined && rec[k] === undefined) rec[k] = round(v, 1);
        }
        byModel.set(m, rec);
      }
    };

    ingest(t6.rows, [['aerodynamicsPhysics', 4], ['envSensorFusion', 5]]);
    ingest(t7.rows, [['navigationPath', 4], ['multiAgentCoord', 5], ['energyResource', 6]]);
    ingest(t8.rows, [['policyCompliance', 4], ['ethicalSafety', 5], ['cyberPhysicalSec', 6]]);
    ingest(t9.rows, [['comparativeSystem', 4], ['hybridIntegrated', 5]]);

    const allKeys = [
      'aerodynamicsPhysics', 'envSensorFusion', 'navigationPath', 'multiAgentCoord', 'energyResource',
      'policyCompliance', 'ethicalSafety', 'cyberPhysicalSec', 'comparativeSystem', 'hybridIntegrated',
    ];
    const rows: LeaderboardRow[] = [];
    for (const [model, metrics] of byModel) {
      const vals = allKeys.map((k) => metrics[k]).filter((v): v is number => v !== undefined);
      if (vals.length !== 10) continue;
      rows.push({
        model,
        open: licenseByModel.get(model) === 'Open',
        score: round(vals.reduce((a, b) => a + b, 0) / vals.length, 2),
        metrics,
      });
    }
    if (rows.length < 25) throw new Error(`uavbench: expected >=25 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
