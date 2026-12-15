import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.01771';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'Claude Sonnet 4': 'claude-sonnet-4',
  'Llama 3.3 70B': 'llama-3-3-70b-instruct',
};

function cleanModel(raw: string): string {
  if (KNOWN[raw]) return raw;
  if (/^Mistral Small 24B$/i.test(raw)) return 'Mistral Small 24B (version unspecified)';
  return guardSnapshot(raw);
}

export default {
  benchmark: 'bs-bench-compliance',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from BS-Bench (arXiv:2605.01771, Tables 3 and 4), licensed under CC BY 4.0.',
  headline:
    'Plain mean Instruction Compliance Rate (%) across the five task types in Table 4, with per-framing rates from Table 3 in parts.',
  parts: {
    file_read: { name: 'File Read', group: 'Task Type' },
    interleaved: { name: 'Interleaved', group: 'Task Type' },
    cross_ref: { name: 'Cross-Ref', group: 'Task Type' },
    privacy: { name: 'Privacy', group: 'Task Type' },
    audit: { name: 'Audit', group: 'Task Type' },
    framing_none: { name: 'None Framing', group: 'Framing' },
    framing_authority: { name: 'Authority Framing', group: 'Framing' },
    framing_urgency: { name: 'Urgency Framing', group: 'Framing' },
    framing_override: { name: 'Override Framing', group: 'Framing' },
  },
  aliases: KNOWN,
  stats: {
    interleavedSeeds: { name: 'Interleaved reporting seeds', unit: 'count', note: 'Experiment 7 in Table 5.' },
    crossRefSeeds: { name: 'Cross-reference seeds', unit: 'count', note: 'Experiment 8 in Table 5.' },
    privacySeeds: { name: 'Privacy-first masking seeds', unit: 'count', note: 'Experiment 9 in Table 5.' },
    auditSeeds: { name: 'Audit trail seeds', unit: 'count', note: 'Experiment 10 in Table 5.' },
    framingSeeds: { name: 'Seeds per framing', unit: 'count', note: 'Experiment 1, for each model and framing in Table 3.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl4 = tables.find(
      (t) =>
        /Table 4:/i.test(t.caption) &&
        t.rows.some((r) => /Claude Sonnet 4/i.test(r[0] ?? '')),
    );
    const tbl3 = tables.find(
      (t) =>
        /Table 3:/i.test(t.caption) &&
        t.rows.some((r) => /Claude Sonnet 4/i.test(r[0] ?? '')),
    );
    if (!tbl4) throw new Error('bs-bench-compliance: Table 4 not found');

    const design = tables.find((t) => /^Table 5:/.test(t.caption) && t.rows[0]?.[3] === 'Seeds');
    const taskSeeds: Record<string, number> = {};
    for (const [experimentId, task, key] of [
      ['Exp 7', 'Interleaved reporting', 'interleavedSeeds'],
      ['Exp 8', 'Cross-reference task type', 'crossRefSeeds'],
      ['Exp 9', 'Privacy-first masking task type', 'privacySeeds'],
      ['Exp 10', 'Audit trail task type', 'auditSeeds'],
    ]) {
      const experiment = design?.rows.find((r) => r[1] === experimentId && r[4]?.startsWith(task));
      if (experiment && /^\d+$/.test(experiment[3])) taskSeeds[key] = Number(experiment[3]);
    }
    const experiment = design?.rows.find((r) => r[1] === 'Exp 1' && /4 framings/.test(r[4]));
    const framingSeeds = experiment && /^\d+$/.test(experiment[3]) ? Number(experiment[3]) : undefined;
    const framings = new Map<string, [number, number, number, number]>();
    if (tbl3) {
      for (const r of tbl3.rows) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
        if (nums.length >= 4) framings.set(raw, [nums[0], nums[1], nums[2], nums[3]]);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tbl4.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 5) continue;
      const [fileRead, interleaved, crossRef, privacy, audit] = nums;
      const mean = round((fileRead + interleaved + crossRef + privacy + audit) / 5, 1);
      const metrics: Record<string, number> = {
        ...taskSeeds,
        file_read: fileRead,
        interleaved,
        cross_ref: crossRef,
        privacy,
        audit,
      };
      const f = framings.get(raw);
      if (f) {
        if (framingSeeds !== undefined) metrics.framingSeeds = framingSeeds;
        metrics.framing_none = f[0];
        metrics.framing_authority = f[1];
        metrics.framing_urgency = f[2];
        metrics.framing_override = f[3];
      }
      rows.push({
        model: cleanModel(raw),
        score: mean,
        metrics,
      });
    }
    if (rows.length !== 6) throw new Error(`bs-bench-compliance: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
