import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.1128.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2409.05137';

export default {
  benchmark: 'readoc',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from READoc (Findings of ACL 2025, Tables 3 and 4), licensed under CC BY 4.0.',
  parts: {
    arxiv: { name: 'READoc-arXiv Average', group: 'Split', unit: 'score', better: 'higher' },
    github: { name: 'READoc-GitHub Average', group: 'Split', unit: 'score', better: 'higher' },
    arxivText: { name: 'arXiv Text Extraction', group: 'READoc-arXiv', unit: 'score', better: 'higher' },
    arxivHeading: { name: 'arXiv Heading Detection', group: 'READoc-arXiv', unit: 'score', better: 'higher' },
    arxivFormula: { name: 'arXiv Formula Conversion', group: 'READoc-arXiv', unit: 'score', better: 'higher' },
    arxivTable: { name: 'arXiv Table Extraction', group: 'READoc-arXiv', unit: 'score', better: 'higher' },
    arxivOrder: { name: 'arXiv Reading Order', group: 'READoc-arXiv', unit: 'score', better: 'higher' },
    githubText: { name: 'GitHub Text Extraction', group: 'READoc-GitHub', unit: 'score', better: 'higher' },
    githubHeading: { name: 'GitHub Heading Detection', group: 'READoc-GitHub', unit: 'score', better: 'higher' },
    githubOrder: { name: 'GitHub Reading Order', group: 'READoc-GitHub', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean READoc overall score (0 to 100 scale) averaging the READoc-arXiv Average (Table 3) and READoc-GitHub Average (Table 4) across all 15 evaluated document structured extraction systems in the Findings of ACL 2025 paper. Higher is better.',
  aliases: {
    'DeepSeek-VL-7B-Chat': 'deepseek-vl-7b-chat',
    'MiniCPM-Llama3-V2.5': 'minicpm-llama3-v-2-5',
    'LLaVa-1.6-Vicuna-13B': 'llava-v1-6-vicuna-13b',
    'InternVL-Chat-V1.5': 'internvl-chat-v1-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec3 = sliceBetween(
      text,
      /Semantic Unit Evaluation\s+Reading\s*\n\s*Methods\s+Text\s+Heading\s+Formula\s+Table\s+Order\s+Average/i,
      /Table 3:/i,
      4000,
    );
    const rows3 = parsePdfRows(sec3, { minNums: 11, maxNums: 11 });
    if (rows3.length !== 15) throw new Error(`readoc: expected 15 rows in Table 3, got ${rows3.length}`);

    const sec4 = sliceBetween(
      text,
      /Semantic Unit Evaluation\s+Reading\s*\n\s*Methods\s+Order\s+Avg\./i,
      /Table 4:/i,
      5000,
    );
    const rows4 = parsePdfRows(sec4, { minNums: 7, maxNums: 7, maxLineWidth: 80 });
    if (rows4.length !== 15) throw new Error(`readoc: expected 15 rows in Table 4, got ${rows4.length}`);

    const map4 = new Map(rows4.map((r) => [r.label, r.nums]));
    const rows: LeaderboardRow[] = [];
    for (const r3 of rows3) {
      const n4 = map4.get(r3.label);
      if (!n4) throw new Error(`readoc: missing Table 4 row for "${r3.label}"`);
      const [tC, tV, hC, hT, fE, fI, tbC, tbT, oB, oT, arxivAvg] = r3.nums;
      const [gTC, gTV, gHC, gHT, gOB, gOT, githubAvg] = n4;
      rows.push({
        model: guardSnapshot(r3.label),
        score: round((arxivAvg + githubAvg) / 2, 2),
        metrics: {
          arxiv: arxivAvg,
          github: githubAvg,
          arxivText: round((tC + tV) / 2, 2),
          arxivHeading: round((hC + hT) / 2, 2),
          arxivFormula: round((fE + fI) / 2, 2),
          arxivTable: round((tbC + tbT) / 2, 2),
          arxivOrder: round((oB + oT) / 2, 2),
          githubText: round((gTC + gTV) / 2, 2),
          githubHeading: round((gHC + gHT) / 2, 2),
          githubOrder: round((gOB + gOT) / 2, 2),
        },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
