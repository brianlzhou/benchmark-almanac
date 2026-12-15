import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2603.07769';

function normKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

const board: Leaderboard = {
  benchmark: 'medq-deg',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'arXiv.org perpetual non-exclusive license (arXiv:2603.07769)',
  headline: 'Average accuracy (%) across five medical image degradation categories at severity levels L1 and L2 (Tables 2, 3, and 6)',
  parts: {
    intensity: { name: 'Intensity Jitter', group: 'Degradation Category (L1 and L2)', unit: '%', better: 'higher' },
    noise: { name: 'Noise', group: 'Degradation Category (L1 and L2)', unit: '%', better: 'higher' },
    resBlur: { name: 'Resolution and Blur', group: 'Degradation Category (L1 and L2)', unit: '%', better: 'higher' },
    artifacts: { name: 'Artifacts', group: 'Degradation Category (L1 and L2)', unit: '%', better: 'higher' },
    motion: { name: 'Motion Interference', group: 'Degradation Category (L1 and L2)', unit: '%', better: 'higher' },
    l0Clean: { name: 'Clean (L0)', group: 'Severity Level', unit: '%', better: 'higher' },
    l1Mild: { name: 'Mild Degradation (L1)', group: 'Severity Level', unit: '%', better: 'higher' },
    l2Severe: { name: 'Severe Degradation (L2)', group: 'Severity Level', unit: '%', better: 'higher' },
    capAvg: { name: 'Capability Avg', group: 'Capability Dimension (L1 and L2)', unit: '%', better: 'higher' },
    cu: { name: 'Clinical Understanding', group: 'Capability Dimension (L1 and L2)', unit: '%', better: 'higher' },
    ip: { name: 'Imaging Perception', group: 'Capability Dimension (L1 and L2)', unit: '%', better: 'higher' },
    ar: { name: 'Anatomical Recognition', group: 'Capability Dimension (L1 and L2)', unit: '%', better: 'higher' },
    bs: { name: 'Basic Science', group: 'Capability Dimension (L1 and L2)', unit: '%', better: 'higher' },
    diag: { name: 'Diagnosis', group: 'Capability Dimension (L1 and L2)', unit: '%', better: 'higher' },
    treat: { name: 'Treatment', group: 'Capability Dimension (L1 and L2)', unit: '%', better: 'higher' },
  },
  aliases: {
    'GPT-5': 'gpt-5',
    'GPT-5.1': 'gpt-5-1',
    'GPT-4.1': 'gpt-4-1',
    'GPT-4.1-mini': 'gpt-4-1-mini',
    'Claude-Sonnet-4.5': 'claude-sonnet-4-5',
    'InternVL3-Instruct(78B)': 'internvl3-78b',
    'Qwen3-VL-Instruct(235B)': 'qwen3-vl-235b-a22b-instruct',
    'Qwen3-VL-Instruct(30B)': 'qwen3-vl-30b-a3b-instruct',
    'InternVL2.5-MPO(38B)': 'internvl2-5-38b-mpo',
    'InternVL3-Instruct(38B)': 'internvl3-38b',
    'InternVL2.5(26B)': 'internvl2-5-26b',
    'GLM-4.5v': 'glm-4-5v',
    'Qwen2-VL-Instruct(72B)': 'qwen2-vl-72b-instruct',
    'Gemma-3(27B)': 'gemma-3-27b',
    'Qwen2.5-VL-Instruct(72B)': 'qwen2-5-vl-72b',
    'Idefics3(8B)': 'idefics3-8b-llama3',
    'Qwen2.5-VL-Instruct(32B)': 'qwen2-5-vl-32b',
    'Qwen2-VL-Instruct(7B)': 'qwen2-vl-7b-instruct',
    'Mistral-Small-3.1-Instruct(24B)': 'mistral-small-3-1',
    'Gemma-3(4B)': 'gemma-3-4b',
    'Janus-Pro(7B)': 'janus-pro-7b',
    'Qwen2.5-VL-Instruct(3B)': 'qwen2-5-vl-3b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table 2\b/i.test(t.caption) && /Capability-level performance/i.test(t.caption));
    const t3 = tables.find((t) => /Table 3\b/i.test(t.caption) && /Degradation-category performance/i.test(t.caption));
    const t6 = tables.find((t) => /Table 6\b/i.test(t.caption) && /severity degrees/i.test(t.caption));
    if (!t2 || !t3 || !t6) throw new Error('MedQ-Deg Tables 2, 3, and 6 not found');

    const skip = (name: string): boolean =>
      !name || /^(Model|Commercial|Open-Source|Medical-?[Ss]pecialized|Avg\.)/i.test(name);

    const capByKey = new Map<string, Record<string, number>>();
    for (const r of t2.rows) {
      const name = r[0]?.trim() ?? '';
      if (skip(name)) continue;
      const capAvg = firstNum(r[1]);
      if (capAvg === undefined) continue;
      const rec: Record<string, number> = { capAvg };
      const keys = ['cu', 'ip', 'ar', 'bs', 'diag', 'treat'];
      keys.forEach((k, idx) => {
        const v = firstNum(r[idx + 2]);
        if (v !== undefined) rec[k] = v;
      });
      capByKey.set(normKey(name), rec);
    }

    const sevByKey = new Map<string, Record<string, number>>();
    for (const r of t6.rows) {
      const name = r[0]?.trim() ?? '';
      if (skip(name)) continue;
      const l0 = firstNum(r[1]);
      const l1 = firstNum(r[2]);
      const l2 = firstNum(r[3]);
      if (l0 === undefined) continue;
      const rec: Record<string, number> = { l0Clean: l0 };
      if (l1 !== undefined) rec.l1Mild = l1;
      if (l2 !== undefined) rec.l2Severe = l2;
      sevByKey.set(normKey(name), rec);
    }

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t3.rows) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-Source General Models$/i.test(heading)) open = true;
        else open = undefined;
        continue;
      }
      const name = r[0]?.trim() ?? '';
      if (skip(name)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;

      const key = normKey(name);
      const metrics: Record<string, number> = {};
      const degKeys = ['intensity', 'noise', 'resBlur', 'artifacts', 'motion'];
      degKeys.forEach((k, idx) => {
        const v = firstNum(r[idx + 2]);
        if (v !== undefined) metrics[k] = v;
      });
      Object.assign(metrics, sevByKey.get(key) ?? {}, capByKey.get(key) ?? {});

      rows.push({
        ...(open !== undefined ? { open } : {}),
        model: guardSnapshot(name),
        score,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
