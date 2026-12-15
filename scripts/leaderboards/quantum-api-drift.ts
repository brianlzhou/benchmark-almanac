import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2607.04072';

// Exact model identities verified from Table 1 (Model ID column).
const MODEL_MAP: Record<string, string> = {
  'GPT-5.3 Codex': 'GPT-5.3-Codex',
  'GPT-5.4 (API)': 'GPT-5.4',
  'GPT-5.4 nano': 'GPT-5.4 Nano',
  'GPT-OSS 120B': 'gpt-oss-120b',
  'Qwen3-Coder': 'Qwen3-Coder (variant unspecified)',
  'Qwen3 32B': 'Qwen3-32B',
  'GLM-4.7 Flash': 'glm-4.7-flash',
  'Llama 3.3': 'Llama 3.3 70B Instruct',
  'Llama 4 Scout': 'Llama 4 Scout',
};

export default {
  benchmark: 'quantum-api-drift',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from quantum-api-drift (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 1, 6, 8, and 10.`,
  headline:
    'Mean Qiskit version fidelity Pass@1 (%, averaged across v0.43, v1.3, and v2.0 diagonal cells) from Table 8, with per-version Pass@1, Pass@3, and drift-repair rates from Table 10 in parts. The Codex CLI reference has unlimited output. The REST API models have a 1024-token output cap.',
  harnesses: 'system',
  parts: {
    v043Pass1: { name: 'Qiskit v0.43 Pass@1', group: 'Version Fidelity (Pass@1)' },
    v13Pass1: { name: 'Qiskit v1.3 Pass@1', group: 'Version Fidelity (Pass@1)' },
    v20Pass1: { name: 'Qiskit v2.0 Pass@1', group: 'Version Fidelity (Pass@1)' },
    v043Pass3: { name: 'Qiskit v0.43 Pass@3', group: 'Version Fidelity (Pass@3)' },
    v13Pass3: { name: 'Qiskit v1.3 Pass@3', group: 'Version Fidelity (Pass@3)' },
    v20Pass3: { name: 'Qiskit v2.0 Pass@3', group: 'Version Fidelity (Pass@3)' },
    repairV1: { name: 'Drift Repair to v1.3', group: 'API-Drift Repair' },
    repairV2: { name: 'Drift Repair to v2.0', group: 'API-Drift Repair' },
  },
  stats: {
    activeParamsB: { name: 'Active parameters', unit: 'billions', note: 'Table 6 reports the number of active parameters at inference.' },
    outputCap: { name: 'REST API output limit', unit: 'tokens' },
    meanPass3: { name: 'Mean Pass@3 Fidelity', unit: '%', better: 'higher' },
    repairOverall: { name: 'Overall Drift Repair Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t8 = tables.find((t) => /Table 8\b/i.test(t.caption) && /Version fidelity summary/i.test(t.caption));
    const t10 = tables.find((t) => /Table 10\b/i.test(t.caption) && /Repair summary/i.test(t.caption));
    if (!t8) throw new Error('quantum-api-drift: Table 8 not found');

    const t1 = tables.find(t => /^Table 1\s*:/.test(t.caption) && t.rows[0]?.[2] === 'Wts');
    const t6 = tables.find(t => /^Table 6\s*:/.test(t.caption) && t.rows[0]?.[2] === 'Active Params');
    if (!t1 || !t6) throw new Error('quantum-api-drift: model tables missing');
    const labels: Record<string, string> = {
      'GPT-5.3 Codex': 'GPT-5.3-codex',
      'Qwen3-Coder': 'Qwen3 Coder',
      'GPT-5.4 nano': 'GPT-5.4 Nano',
      'GLM-4.7 Flash': 'GLM 4.7 Flash',
    };
    const cards = new Map<string, { open: boolean; params?: number; cap: number | 'unlimited' }>();
    let cap: number | 'unlimited' | undefined;
    for (const r of t1.rows.slice(1)) {
      if (r[0] === 'Codex CLI reference (unlimited output tokens)') { cap = 'unlimited'; continue; }
      const limited = r[0].match(/^REST API models, (\d+)-token output cap$/);
      if (limited) { cap = Number(limited[1]); continue; }
      if (r[2] !== 'Open' && r[2] !== 'Closed') continue;
      const size = r[4]?.match(/^(\d+(?:\.\d+)?)\s*([BT])(?:\s*\/.*)?$/);
      const params = size ? Number(size[1]) * (size[2] === 'T' ? 1000 : 1) : undefined;
      if (cap === undefined) throw new Error('quantum-api-drift: missing output protocol');
      cards.set(r[0], { open: r[2] === 'Open', params, cap });
    }
    const active = new Map(t6.rows.slice(1).map(r => [r[0], r[2]?.match(/^(\d+(?:\.\d+)?)B$/)]));
    const intervals = new Map<string, Record<string, number>>();
    const repairByModel = new Map<string, { overall?: number; v1?: number; v2?: number }>();
    if (t10) {
      for (const r of t10.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        if (!raw) continue;
        const bounds: Record<string, number> = {};
        for (const [j, key] of ['repairOverall', 'repairV1', 'repairV2'].entries()) {
          const ci = r[4 + j * 4]?.match(/^\[(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)\]$/);
          if (!ci) continue;
          bounds[key + 'Low'] = round(Number(ci[1]) * 100, 2);
          bounds[key + 'High'] = round(Number(ci[2]) * 100, 2);
        }
        intervals.set(raw, bounds);
        repairByModel.set(raw, {
          overall: firstNum(r[3]),
          v1: firstNum(r[7]),
          v2: firstNum(r[11]),
        });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t8.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const v043p1 = firstNum(r[1]);
      const v13p1 = firstNum(r[2]);
      const v20p1 = firstNum(r[3]);
      const meanP1 = firstNum(r[4]);
      const v043p3 = firstNum(r[5]);
      const v13p3 = firstNum(r[6]);
      const v20p3 = firstNum(r[7]);
      const meanP3 = firstNum(r[8]);
      if (meanP1 === undefined) continue;

      const label = labels[raw] ?? raw;
      const card = cards.get(label);
      if (!card || (raw === 'GPT-5.4 (Codex CLI)' ? card.cap !== 'unlimited' : card.cap !== 1024)) {
        throw new Error('quantum-api-drift: unexpected model or output cap for ' + raw);
      }
      const size = active.get(label);
      const metrics: Record<string, number> = { ...intervals.get(raw) };
      if (size) metrics.activeParamsB = Number(size[1]);
      if (card.cap !== 'unlimited') metrics.outputCap = card.cap;
      if (v043p1 !== undefined) metrics.v043Pass1 = round(v043p1 * 100, 2);
      if (v13p1 !== undefined) metrics.v13Pass1 = round(v13p1 * 100, 2);
      if (v20p1 !== undefined) metrics.v20Pass1 = round(v20p1 * 100, 2);
      if (v043p3 !== undefined) metrics.v043Pass3 = round(v043p3 * 100, 2);
      if (v13p3 !== undefined) metrics.v13Pass3 = round(v13p3 * 100, 2);
      if (v20p3 !== undefined) metrics.v20Pass3 = round(v20p3 * 100, 2);
      if (meanP3 !== undefined) metrics.meanPass3 = round(meanP3 * 100, 2);

      const rep = repairByModel.get(raw);
      if (rep?.overall !== undefined) metrics.repairOverall = round(rep.overall * 100, 2);
      if (rep?.v1 !== undefined) metrics.repairV1 = round(rep.v1 * 100, 2);
      if (rep?.v2 !== undefined) metrics.repairV2 = round(rep.v2 * 100, 2);

      if (card.cap === 'unlimited') {
        rows.push({
          model: 'GPT-5.4',
          harness: 'Codex',
          open: card.open,
          setting: 'medium',
          score: round(meanP1 * 100, 2),
          metrics,
        });
      } else {
        rows.push({
          model: guardSnapshot(MODEL_MAP[raw] ?? raw),
          open: card.open,
          ...(card.params !== undefined ? { params: card.params } : {}),
          score: round(meanP1 * 100, 2),
          metrics,
        });
      }
    }

    if (rows.length < 17) throw new Error(`quantum-api-drift: expected >=17 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
