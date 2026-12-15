import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, parsePdfRows, round } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-acl.1976/';
const PDF_URL = 'https://aclanthology.org/2026.findings-acl.1976.pdf';

const MODEL_MAP: Record<string, string> = {
  'Claude-sonnet-4.5': 'Claude Sonnet 4.5',
  'Claude-sonnet-3.7': 'Claude 3.7 Sonnet',
  'DeepSeek-V3.1': 'DeepSeek-V3.1',
  'Qwen3-Coder': 'Qwen3-Coder-480B-A35B-Instruct',
  'Qwen3-Coder-480B': 'Qwen3-Coder-480B-A35B-Instruct',
  'Kimi-K2': 'Kimi-K2-0905',
  'GLM-4.6': 'GLM-4.6',
  'GPT-oss-120B': 'gpt-oss-120b',
};

function normModel(raw: string): string {
  return MODEL_MAP[raw.trim()] ?? raw.trim();
}

const board: Leaderboard = {
  benchmark: 'swe-mutation',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 2, 3, and 4 from Findings of ACL 2026 (ACL Anthology, CC BY 4.0).',
  headline: 'Mean of test repair and test generation Relative Detection Rate (RDR, %) from Tables 2 and 3, since the paper reports the two Python tasks separately.',
  harnesses: 'system',
  reference: ['mini-SWE-agent'],
  parts: {
    testRepair: { name: 'Test repair', group: 'Task', note: 'Relative Detection Rate (%) on the 500-instance Python test repair task (Table 2).' },
    testGeneration: { name: 'Test generation', group: 'Task', note: 'Relative Detection Rate (%) on the 500-instance Python test generation task (Table 3).' },
    multilingualRepair: { name: 'Multilingual test repair', group: 'Task', note: 'Relative Detection Rate (%) averaged across nine non-Python languages on test repair under mini-SWE-agent (Table 4).' },
  },
  stats: {
    repairPass1: { name: 'Test repair Pass@1', unit: '%', better: 'higher', note: 'Valid executable test suite rate on the Python test repair task (Table 2).' },
    repairVrr: { name: 'Test repair VRR', unit: '%', better: 'higher', note: 'Verified Reproduction Rate on the Python test repair task (Table 2).' },
    genPass1: { name: 'Test generation Pass@1', unit: '%', better: 'higher', note: 'Valid executable test suite rate on the Python test generation task (Table 3).' },
    genVrr: { name: 'Test generation VRR', unit: '%', better: 'higher', note: 'Verified Reproduction Rate on the Python test generation task (Table 3).' },
    multilingualVrr: { name: 'Multilingual test repair VRR', unit: '%', better: 'higher', note: 'Verified Reproduction Rate across nine non-Python languages under mini-SWE-agent (Table 4).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t2Sec = sliceBetween(text, /Table\s+2:\s+Performance comparison on test repair/i, /Table\s+3:/i, 4000);
    const t3Sec = sliceBetween(text, /Table\s+3:\s+Performance comparison on test generation/i, /Table\s+4:/i, 4000);
    const t4Sec = sliceBetween(text, /Table\s+4:\s+Performance of LLMs on test repair/i, /4\.5\s+Results|Figure\s+4|Table\s+5:/i, 4000);

    const t2Rows = parsePdfRows(t2Sec, { minNums: 6, maxNums: 6 });
    const t3Rows = parsePdfRows(t3Sec, { minNums: 6, maxNums: 6 });
    if (t2Rows.length < 7 || t3Rows.length < 7) {
      throw new Error(`swe-mutation: expected 7 rows in Tables 2 and 3, got ${t2Rows.length} and ${t3Rows.length}`);
    }

    const t3ByModel = new Map<string, number[]>();
    for (const r of t3Rows) t3ByModel.set(normModel(r.label), r.nums);

    const t4ByModel = new Map<string, number[]>();
    for (const line of t4Sec.split(/\r?\n/)) {
      const m = line.match(/(Claude-sonnet-4\.5|DeepSeek-V3\.1|Qwen3-Coder|Kimi-K2|GLM-4\.6)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (m) t4ByModel.set(normModel(m[1]), [Number(m[2]), Number(m[3]), Number(m[4])]);
    }

    const rows: LeaderboardRow[] = [];
    for (const r2 of t2Rows) {
      const model = normModel(r2.label);
      const n2 = r2.nums;
      const n3 = t3ByModel.get(model);
      if (!n3) throw new Error(`swe-mutation: missing Table 3 row for ${model}`);

      const mMulti = t4ByModel.get(model);
      const miniMetrics: Record<string, number> = {
        testRepair: n2[2],
        testGeneration: n3[2],
        repairPass1: n2[0],
        repairVrr: n2[1],
        genPass1: n3[0],
        genVrr: n3[1],
      };
      if (mMulti) {
        miniMetrics.multilingualRepair = mMulti[2];
        miniMetrics.multilingualVrr = mMulti[1];
      }
      rows.push({
        model,
        harness: 'mini-SWE-agent',
        score: round((n2[2] + n3[2]) / 2, 2),
        metrics: miniMetrics,
      });

      rows.push({
        model,
        harness: 'Claude Code',
        score: round((n2[5] + n3[5]) / 2, 2),
        metrics: {
          testRepair: n2[5],
          testGeneration: n3[5],
          repairPass1: n2[3],
          repairVrr: n2[4],
          genPass1: n3[3],
          genVrr: n3[4],
        },
      });
    }
    return rows;
  },
};

export default board;
