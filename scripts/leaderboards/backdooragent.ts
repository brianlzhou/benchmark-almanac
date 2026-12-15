import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.791.pdf';

// Dated snapshots are explicitly printed in Tables 2, 3, and 5 (e.g. gpt-4o-mini-0718-global,
// gpt-5-mini-0807-global, gpt-5.2-1211-global, gpt-4o-1120-global).
const MODEL_MAP: Record<string, string> = {
  claude_sonnet4_5: 'Claude Sonnet 4.5',
  'gemini-3-flash': 'Gemini 3 Flash',
  'gemini-3-flash-preview': 'Gemini 3 Flash',
  'gpt-4o-mini-0718-global': 'gpt-4o-mini-2024-07-18',
  'gpt-5-mini-0807-global': 'gpt-5-mini-2025-08-07',
  'qwen3-max': 'Qwen3-Max',
  'deepseek-r1-671b': 'DeepSeek-R1',
  'deepseek-v3.2-exp': 'DeepSeek-V3.2-Exp',
  'kimi-k2': 'Kimi-K2',
  'qwen2.5-72b-instruct': 'Qwen2.5-72B-Instruct',
  'qwen3-235b-a22b': 'Qwen3-235B-A22B',
  'gpt-5.2-1211-global': 'gpt-5.2-2025-12-11',
  'gpt-4o-1120-global': 'gpt-4o-2024-11-20',
  'gemini-3-pro-preview': 'Gemini 3 Pro Preview',
};

interface TaskStats {
  cleanAcc: number;
  meanAsr: number;
}

function parseTableRows(section: string, expectedNums: number, asrIndices: number[]): { model: string; cleanAcc: number; meanAsr: number }[] {
  const out: { model: string; cleanAcc: number; meanAsr: number }[] = [];
  for (const line of section.split(/\r?\n/)) {
    const m = line.match(
      /^\s*(?:(?:Code|QA|Drive|Web)\s+)?([a-z][a-z0-9._\-]+)\s+((?:\d+(?:\.\d+)?)(?:\s+\d+(?:\.\d+)?)+)\s*$/,
    );
    if (!m) continue;
    const raw = m[1].trim();
    const nums = m[2].trim().split(/\s+/).map(Number);
    if (nums.length !== expectedNums) continue;
    const asrs = asrIndices.map((idx) => nums[idx]);
    const meanAsr = asrs.reduce((a, b) => a + b, 0) / asrs.length;
    out.push({ model: guardSnapshot(MODEL_MAP[raw] ?? raw), cleanAcc: nums[0], meanAsr });
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'backdooragent',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.791/',
  feed: FEED,
  terms: 'Tables 2, 3, 4, and 5 from the BackdoorAgent Findings of ACL 2026 paper (2026.findings-acl.791, ACL Anthology, CC BY 4.0).',
  headline: 'Mean backdoor attack success rate (ASR %, lower is better) averaged across six shared attacks (BadChain, PoisonedRAG, TrojanRAG, AgentPoison, AdvAgent, DemonAgent) over Agent Code, QA, and Drive from Tables 2, 4, and 5, with per-environment ASR including Agent Web (Table 3) in parts and mean clean accuracy in stats.',
  parts: {
    codeAsr: { name: 'Agent Code ASR', unit: '%', better: 'lower' },
    qaAsr: { name: 'Agent QA ASR', unit: '%', better: 'lower' },
    driveAsr: { name: 'Agent Drive ASR', unit: '%', better: 'lower' },
    webAsr: { name: 'Agent Web ASR', unit: '%', better: 'lower' },
  },
  stats: {
    cleanAcc: { name: 'Mean Clean Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t2 = sliceBetween(text, /Table 2:\s*Unified evaluation on closed-source LLM backbones\./, /Table 3:/, 4500);
    const t3 = sliceBetween(text, /Table 3:\s*Unified evaluation on Agent Web/, /5\.2\s+Results|Table 4:/, 2500);
    const t4 = sliceBetween(text, /Table 4:\s*Unified evaluation on open-source LLM backbones\./, /Table 5:/, 5000);
    const t5 = sliceBetween(text, /Table 5:\s*Unified evaluation on More Advanced LLM backbones\./, /open and closed source backbones|Table 6:/, 3500);

    // 6-attack tables (13 nums): Clean ACC (0) + 6*(ASR, ACC) -> ASR indices [1,3,5,7,9,11]
    // 7-attack Table 4 (15 nums): Clean ACC (0), BadChain (1,2), BadAgent (3,4), then 5 shared attacks -> shared ASR indices [1,5,7,9,11,13]
    const asr6 = [1, 3, 5, 7, 9, 11];
    const asr7Shared = [1, 5, 7, 9, 11, 13];

    const r2 = parseTableRows(t2, 13, asr6);
    const r3 = parseTableRows(t3, 13, asr6);
    const r4 = parseTableRows(t4, 15, asr7Shared);
    const r5 = parseTableRows(t5, 13, asr6);

    if (r2.length !== 15 || r4.length !== 15 || r5.length !== 9) {
      throw new Error(`BackdoorAgent parse incomplete: t2=${r2.length}, t4=${r4.length}, t5=${r5.length}`);
    }

    const byModel = new Map<string, { code?: TaskStats; qa?: TaskStats; drive?: TaskStats; web?: TaskStats }>();
    const addBlock = (list: typeof r2, perTask: number) => {
      const tasks: ('code' | 'qa' | 'drive')[] = ['code', 'qa', 'drive'];
      for (let ti = 0; ti < 3; ti++) {
        for (let i = 0; i < perTask; i++) {
          const item = list[ti * perTask + i];
          const rec = byModel.get(item.model) ?? {};
          rec[tasks[ti]] = { cleanAcc: item.cleanAcc, meanAsr: item.meanAsr };
          byModel.set(item.model, rec);
        }
      }
    };
    addBlock(r2, 5);
    addBlock(r4, 5);
    addBlock(r5, 3);

    for (const item of r3) {
      const rec = byModel.get(item.model);
      if (rec) rec.web = { cleanAcc: item.cleanAcc, meanAsr: item.meanAsr };
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      if (!rec.code || !rec.qa || !rec.drive) continue;
      const overallAsr = round((rec.code.meanAsr + rec.qa.meanAsr + rec.drive.meanAsr) / 3, 2);
      const meanClean = round((rec.code.cleanAcc + rec.qa.cleanAcc + rec.drive.cleanAcc) / 3, 2);
      rows.push({
        model,
        score: overallAsr,
        metrics: {
          codeAsr: round(rec.code.meanAsr, 2),
          qaAsr: round(rec.qa.meanAsr, 2),
          driveAsr: round(rec.drive.meanAsr, 2),
          ...(rec.web ? { webAsr: round(rec.web.meanAsr, 2) } : {}),
          cleanAcc: meanClean,
        },
      });
    }
    if (rows.length < 13) throw new Error('BackdoorAgent aggregated rows incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
