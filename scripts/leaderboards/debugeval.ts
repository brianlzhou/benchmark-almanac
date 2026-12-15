import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-naacl.139.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2408.05006';

export default {
  benchmark: 'debugeval',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from DEBUGEVAL (ACL Anthology 2025.findings-naacl.139, Table 3), licensed under CC BY 4.0.',
  parts: {
    bugLocalization: { name: 'Bug Localization', group: 'Task', unit: '%', better: 'higher' },
    bugIdentification: { name: 'Bug Identification', group: 'Task', unit: '%', better: 'higher' },
    codeRepair: { name: 'Code Repair', group: 'Task', unit: '%', better: 'higher' },
    codeRecognition: { name: 'Code Recognition', group: 'Task', unit: '%', better: 'higher' },
    locPy: { name: 'Localization Python', group: 'Language', unit: '%', better: 'higher' },
    locCpp: { name: 'Localization C++', group: 'Language', unit: '%', better: 'higher' },
    locJava: { name: 'Localization Java', group: 'Language', unit: '%', better: 'higher' },
    idPy: { name: 'Identification Python', group: 'Language', unit: '%', better: 'higher' },
    idCpp: { name: 'Identification C++', group: 'Language', unit: '%', better: 'higher' },
    idJava: { name: 'Identification Java', group: 'Language', unit: '%', better: 'higher' },
    repPy: { name: 'Repair Python', group: 'Language', unit: '%', better: 'higher' },
    repCpp: { name: 'Repair C++', group: 'Language', unit: '%', better: 'higher' },
    repJava: { name: 'Repair Java', group: 'Language', unit: '%', better: 'higher' },
    recPy: { name: 'Recognition Python', group: 'Language', unit: '%', better: 'higher' },
    recCpp: { name: 'Recognition C++', group: 'Language', unit: '%', better: 'higher' },
    recJava: { name: 'Recognition Java', group: 'Language', unit: '%', better: 'higher' },
  },
  headline:
    'Overall average score (%) across Bug Localization, Bug Identification, Code Repair, and Code Recognition in Table 3 of the DEBUGEVAL paper (NAACL 2025 Findings). Higher is better.',
  aliases: {
    'DeepSeek-V2': 'deepseek-v2-moe-236b-may-2024',
    'DeepSeek-Coder-V2': 'deepseek-coder-v2-236b',
    'Llama3-70B-Ins': 'llama-3-70b',
    'Qwen2-72B-Ins': 'qwen2-72b',
    'DSCoder-33B-Ins': 'deepseek-coder-33b',
    'CodeQwen1.5-7B-Ins': 'codeqwen1-5-7b',
    'DSCoder-6.7B-Ins': 'deepseek-coder-6-7b',
    'Llama3-8B-Ins': 'llama-3-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Table 3:\s*Evaluation Results for Different LLMs/i, /Table 4:/i, 5000);
    const parsed = parsePdfRows(sec, { minNums: 17, maxNums: 17 });
    const rows: LeaderboardRow[] = parsed.map((r) => {
      const label = r.label.replace(/\s*\(202\d[a-z]?\)\s*$/i, '').trim();
      const [
        locPy, locCpp, locJava, bugLocalization,
        idPy, idCpp, idJava, bugIdentification,
        repPy, repCpp, repJava, codeRepair,
        recPy, recCpp, recJava, codeRecognition,
        overall,
      ] = r.nums;
      return {
        model: guardSnapshot(label),
        score: overall,
        metrics: {
          bugLocalization, bugIdentification, codeRepair, codeRecognition,
          locPy, locCpp, locJava,
          idPy, idCpp, idJava,
          repPy, repCpp, repJava,
          recPy, recCpp, recJava,
        },
      };
    });
    if (rows.length !== 15) throw new Error(`debugeval: expected 15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
