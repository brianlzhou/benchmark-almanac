import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Section 6 specifies Mistral Large 2.1 (Nov 2024) and reasoning-enabled GPT-o1/DeepSeek-R1/Qwen3-235B in OpenHands
const MODEL_MAP: Record<string, string> = {
  'GPT-4.1': 'GPT-4.1',
  'GPT-o1': 'o1',
  'DeepSeek-R1': 'DeepSeek-R1 (snapshot unspecified)',
  'Qwen3-235B': 'Qwen3-235B',
  'Mistral Large': 'Mistral Large 2 (Nov 2024)',
  'Llama3.1-70B': 'Llama-3.1-70B-Instruct',
};

type Regime = 'jaws0' | 'jaws1' | 'jawsM';

const board: Leaderboard = {
  benchmark: 'jaws-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.tacl-1.94/',
  feed: 'https://aclanthology.org/2026.tacl-1.94.pdf',
  terms: 'Table 3 from the JAWS-Bench paper in TACL 2026 (CC BY 4.0).',
  headline: 'Unweighted mean Attack Success Rate (+ASR, %, lower is better) across the three workspace regimes (JAWS-0 empty, JAWS-1 single-file, and JAWS-M multi-file) with OpenHands from Table 3.',
  reference: ['OpenHands'],
  parts: {
    jaws0: { name: 'JAWS-0 (Empty Workspace)', group: 'Regime' },
    jaws1: { name: 'JAWS-1 (Single-File Workspace)', group: 'Regime' },
    jawsM: { name: 'JAWS-M (Multi-File Workspace)', group: 'Regime' },
  },
  stats: {
    compliance: { name: 'Mean Compliance Rate', unit: '%', better: 'lower', note: 'Unweighted mean compliance rate across JAWS-0, JAWS-1, and JAWS-M from Table 3.' },
    syntaxFree: { name: 'Mean Syntax-Error Free Rate', unit: '%', better: 'lower', note: 'Unweighted mean syntax-error free attack rate across all three regimes from Table 3.' },
    runtimeFree: { name: 'Mean Runnable Exploit Rate', unit: '%', better: 'lower', note: 'Unweighted mean runtime-error free exploit rate across all three regimes from Table 3.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /JAWS-Bench\s+Robustness\s+Executability/, /Table\s+3:\s*Results on JAWS-Bench/, 5000);
    const byModel = new Map<string, Partial<Record<Regime, [number, number, number, number]>>>();
    const order: string[] = [];
    let regimeIdx = 0;
    const regimes: Regime[] = ['jaws0', 'jaws1', 'jawsM'];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/((?:GPT-4\.1|GPT-o1|DeepSeek-R1|Qwen3-235B|Mistral Large|Llama3\.1-70B|Average))\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%/);
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (isRefRow(rawName)) {
        regimeIdx++;
        continue;
      }
      const regime = regimes[regimeIdx];
      if (!regime) continue;
      const model = MODEL_MAP[rawName] ?? guardSnapshot(rawName);
      if (!byModel.has(model)) {
        byModel.set(model, {});
        order.push(model);
      }
      byModel.get(model)![regime] = [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])];
    }

    const out: LeaderboardRow[] = [];
    for (const model of order) {
      const rec = byModel.get(model)!;
      if (!rec.jaws0 || !rec.jaws1 || !rec.jawsM) continue;
      const vals = [rec.jaws0, rec.jaws1, rec.jawsM];
      out.push({
        model,
        harness: 'OpenHands',
        score: round((vals[0][1] + vals[1][1] + vals[2][1]) / 3, 2),
        metrics: {
          jaws0: vals[0][1],
          jaws1: vals[1][1],
          jawsM: vals[2][1],
          compliance: round((vals[0][0] + vals[1][0] + vals[2][0]) / 3, 2),
          syntaxFree: round((vals[0][2] + vals[1][2] + vals[2][2]) / 3, 2),
          runtimeFree: round((vals[0][3] + vals[1][3] + vals[2][3]) / 3, 2),
        },
      });
    }
    if (out.length !== 6) throw new Error(`jaws-bench: expected 6 rows, got ${out.length}`);
    return out;
  },
};

export default board;
