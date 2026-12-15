import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1669.pdf';

// Appendix A.1 and footnotes 1-2 specify: gpt-5.1-2025-11-13, GLM-4.5V, qwen-vl-max(stable),
// UI-TARS-7B (UI-TARS-1.5-7B), GUI-Owl-7B, and bare Qwen-3-VL-8B (guarded for unspecified variant).
const MODEL_MAP: Record<string, string> = {
  'GPT-5.1': 'gpt-5.1-2025-11-13',
  'GLM-4.5v': 'GLM-4.5V',
  'GLM-4.5V': 'GLM-4.5V',
  'QwenVL-Max': 'Qwen-VL-Max',
  'UI-TARS-1.5': 'UI-TARS-1.5-7B',
  'GUI-Owl': 'GUI-Owl-7B',
  'Qwen3-VL': 'Qwen3-VL-8B',
};

const board: Leaderboard = {
  benchmark: 'androidintent',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1669/',
  feed: FEED,
  terms: 'Tables 3 and 4 from the PersonalAlign (AndroidIntent) ACL 2026 paper (2026.acl-long.1669, ACL Anthology, CC BY 4.0).',
  headline: 'Cumulative Successful Rate (CSR %) under vague personalized instructions on AndroidIntent from Table 3, with vague-instruction Type Accuracy and SSR and Table 4 proactive intent alignment scores in parts, and complete-instruction CSR and proactive identification metrics in stats.',
  parts: {
    vagueType: { name: 'Vague Instruction Type Accuracy', unit: '%' },
    vagueSsr: { name: 'Vague Instruction Step Success Rate (SSR)', unit: '%' },
    proactiveSemantic: { name: 'Proactive Intent Alignment (Semantic)', unit: '%' },
    proactiveJudgment: { name: 'Proactive Intent Alignment (Judgment)', unit: '%' },
  },
  stats: {
    completeCsr: { name: 'Complete Instruction CSR', unit: '%', better: 'higher' },
    proactiveF1: { name: 'Proactive Identification F1', unit: '%', better: 'higher' },
    proactiveFalseAlarm: { name: 'Proactive False-Alarm Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);

    // Table 3 sits on the right side of the page beside Figure 5; parse right column cleanly.
    const t3 = sliceBetween(
      text,
      /Table 3:\s*Impact of instruction-induced degradation/,
      /Figure 5:\s*Overview of HIM-Agent/,
      6000,
    );
    const completeList: [number, number, number][] = [];
    const vagueList: [number, number, number][] = [];
    const t3Models: string[] = [];
    for (const rawLine of t3.split(/\r?\n/)) {
      const right = rawLine.slice(105);
      const vm = right.match(/(\d+\.\d+)↓\d+\.\d+%\s+(\d+\.\d+)↓\d+\.\d+%\s+(\d+\.\d+)↓\d+\.\d+%/);
      if (vm) {
        vagueList.push([Number(vm[1]), Number(vm[2]), Number(vm[3])]);
        continue;
      }
      const cm = right.match(/(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (cm) {
        completeList.push([Number(cm[1]), Number(cm[2]), Number(cm[3])]);
        continue;
      }
      const mm = right.match(/\b(GPT-5\.1|GLM-4\.5v|QwenVL-Max|UI-TARS-1\.5|GUI-Owl|Qwen3-VL)\b/);
      if (mm) t3Models.push(mm[1]);
    }
    if (t3Models.length !== 6 || completeList.length !== 6 || vagueList.length !== 6) {
      throw new Error(
        `AndroidIntent Table 3 parse mismatch: models=${t3Models.length}, comp=${completeList.length}, vague=${vagueList.length}`,
      );
    }

    // Table 4: Proactive service alignment metrics for the same 6 GUI agents.
    const t4 = sliceBetween(
      text,
      /Table 4:\s*GUI agent performance in proactive service\./,
      /Table 5:\s*Execution performance/,
      2500,
    );
    const proactiveByModel = new Map<string, { sem: number; judg: number; fa: number; f1: number }>();
    for (const line of t4.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(GPT-5\.1|GLM-4\.5V|QwenVL-Max|UI-TARS-1\.5|GUI-Owl|Qwen3-VL)\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s*$/,
      );
      if (!m) continue;
      const canon = guardSnapshot(MODEL_MAP[m[1]] ?? m[1]);
      proactiveByModel.set(canon, {
        sem: Number(m[2]),
        judg: Number(m[3]),
        fa: Number(m[6]),
        f1: Number(m[7]),
      });
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < 6; i++) {
      const model = guardSnapshot(MODEL_MAP[t3Models[i]] ?? t3Models[i]);
      const [cType, cSsr, cCsr] = completeList[i];
      const [vType, vSsr, vCsr] = vagueList[i];
      void cType;
      void cSsr;
      const p = proactiveByModel.get(model);
      if (!p) throw new Error(`AndroidIntent missing Table 4 entry for ${model}`);
      rows.push({
        model,
        score: vCsr,
        metrics: {
          vagueType: vType,
          vagueSsr: vSsr,
          proactiveSemantic: p.sem,
          proactiveJudgment: p.judg,
          completeCsr: cCsr,
          proactiveF1: p.f1,
          proactiveFalseAlarm: p.fa,
        },
      });
    }
    return rows;
  },
};

export default board;
