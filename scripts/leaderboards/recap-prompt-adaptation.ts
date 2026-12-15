// RECAP evaluates continual prompt adaptation under evolving policy and compliance constraints
// across three schedules (Interleaved-20, Clustered-20, Rule-Only-15). Tables 6, 7, 8, 9, and 16
// report trajectory-level satisfaction, forgetting, regression, edit/delete fidelity, and efficiency
// across 5 backbone LLMs and 6 methods (Base LLM plus 5 adaptation frameworks).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1684.pdf';

function canonicalMethod(raw: string): string {
  const s = cleanCell(raw);
  if (/^Base LLM$/i.test(s)) return 'Base LLM';
  if (/^Dyn\.\s*Cheat/i.test(s)) return 'Dynamic Cheatsheet';
  return s;
}

const BACKBONE_TABLES: { model: string; effIdx?: number; startRe: RegExp; endRe?: RegExp; hasEff?: boolean }[] = [
  { model: 'Llama-3.1-8B-Instruct', effIdx: 0, startRe: /Table 6:\s*Trajectory-level results for Llama 3\.1 8B/, endRe: /H\s+Failure Mode Analysis/ },
  { model: 'gpt-oss-20b', effIdx: 1, startRe: /Table 7:\s*Trajectory-level results for GPT-OSS 20B/, endRe: /Table 8:\s*Trajectory-level/ },
  { model: 'Llama-3.3-70B-Instruct', effIdx: 2, startRe: /Table 8:\s*Trajectory-level results for Llama 3\.3 70B/, endRe: /Failure 6:/ },
  { model: 'gpt-oss-120b', effIdx: 3, startRe: /Table 9:\s*Trajectory-level results for GPT-OSS 120B/, endRe: /Table 10:\s*Efficiency metrics/ },
  { model: 'gemma-4-26b-a4b-it', startRe: /Table 16:\s*Trajectory-level and efficiency results for Gemma-4-26B-A4B/, hasEff: true },
];

const board: Leaderboard = {
  benchmark: 'recap-prompt-adaptation',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1684/',
  feed: FEED,
  terms: 'Tables 6, 7, 8, 9, 10, and 16 from the RECAP EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  harnesses: 'system',
  stats: {
    initSat: { name: 'Initial satisfaction', unit: '%', better: 'higher', note: 'Constraint satisfaction at the start of each schedule.' },
    finalSat: { name: 'Final satisfaction', unit: '%', better: 'higher', note: 'Constraint satisfaction at the final step of each schedule.' },
    forgetting: { name: 'Peak forgetting', unit: '%', better: 'lower' },
    collateral: { name: 'Collateral damage', unit: '%', better: 'lower' },
    bwt: { name: 'Backward transfer', unit: '%', better: 'higher' },
    editSwitch: { name: 'Edit switch accuracy', unit: '%', better: 'higher' },
    unlearningFidelity: { name: 'Unlearning fidelity', unit: '%', better: 'higher' },
    stepLatency: { name: 'Mean step latency', unit: 'seconds', better: 'lower', note: 'Mean adaptation plus generation latency per step.' },
    totalTokens: { name: 'Total tokens per run', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);

    // Table 10: efficiency across the 4 original backbones
    const t10 = sliceBetween(text, /Table 10:\s*Efficiency metrics across the four original backbones/, /other requirements in the instruction/, 2500);
    const effMap = new Map<string, { lat: number; tok: number }[]>();
    for (const line of t10.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(Base LLM|ICL|Dyn\. Cheat\.|ACE|GEPA|MIPROv2)\s+(\d+\.\d+)\s+([\d,]+)K\s+(\d+\.\d+)\s+([\d,]+)K\s+(\d+\.\d+)\s+([\d,]+)K\s+(\d+\.\d+)\s+([\d,]+)K\s*$/,
      );
      if (!m) continue;
      const method = canonicalMethod(m[1]);
      effMap.set(method, [
        { lat: Number(m[2]), tok: Number(m[3].replace(/,/g, '')) * 1000 },
        { lat: Number(m[4]), tok: Number(m[5].replace(/,/g, '')) * 1000 },
        { lat: Number(m[6]), tok: Number(m[7].replace(/,/g, '')) * 1000 },
        { lat: Number(m[8]), tok: Number(m[9].replace(/,/g, '')) * 1000 },
      ]);
    }

    const rows: LeaderboardRow[] = [];
    for (const spec of BACKBONE_TABLES) {
      const section = sliceBetween(text, spec.startRe, spec.endRe, 2500);
      for (const line of section.split(/\r?\n/)) {
        const m = line.match(
          /^\s*(Base LLM|ICL|Dyn\. Cheat(?:sheet|\.)|ACE|GEPA|MIPROv2)\s+((?:-?\d+\.\d+±\d+\.\d+\s*){8})(.*)$/,
        );
        if (!m) continue;
        const method = canonicalMethod(m[1]);
        const vals = [...m[2].matchAll(/(-?\d+\.\d+)±\d+\.\d+/g)].map((x) => Number(x[1]));
        if (vals.length !== 8) continue;
        const [sat, init, fin, forg, coll, bwt, sw, uf] = vals;

        let stepLatency: number | undefined;
        let totalTokens: number | undefined;
        if (spec.hasEff) {
          const em = m[3].trim().match(/^(\d+\.\d+)\s+([\d,]+)$/);
          if (em) {
            stepLatency = round(Number(em[1]), 2);
            totalTokens = Number(em[2].replace(/,/g, ''));
          }
        } else if (spec.effIdx !== undefined) {
          const eff = effMap.get(method)?.[spec.effIdx];
          if (eff) {
            stepLatency = round(eff.lat, 2);
            totalTokens = eff.tok;
          }
        }

        rows.push({
          model: guardSnapshot(spec.model),
          ...(method !== 'Base LLM' ? { harness: method } : {}),
          score: round(sat * 100, 2),
          metrics: {
            initSat: round(init * 100, 2),
            finalSat: round(fin * 100, 2),
            forgetting: round(forg * 100, 2),
            collateral: round(coll * 100, 2),
            bwt: round(bwt * 100, 2),
            editSwitch: round(sw * 100, 2),
            unlearningFidelity: round(uf * 100, 2),
            ...(stepLatency !== undefined ? { stepLatency } : {}),
            ...(totalTokens !== undefined ? { totalTokens } : {}),
          },
        });
      }
    }

    if (rows.length < 30) throw new Error(`RECAP: expected 30 rows across 5 backbones, got ${rows.length}`);
    return rows;
  },
};

export default board;
