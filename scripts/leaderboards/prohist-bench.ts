// ProHist-Bench tests historical research reasoning on Chinese imperial examination questions.
// Table 9 reports detailed scores across Term Interpretation (T1), Fact QA (T2), Historical Reasoning (T3), and their average.
// Average Rubric Score (RS) is the headline score, with task Rubric Scores in parts and average BLEU, ROUGE, and BERTScore in stats.
// One model (gpt-oss-20b) failed all tasks and has no numeric score in Table 9.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.1378.pdf';

const board: Leaderboard = {
  benchmark: 'prohist-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1378/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.acl-long.1378/.',
  aliases: {
    'GPT-o3-2025-04-16': 'o3',
    'Gemini-3-Pro-Preview': 'gemini-3-pro',
    'Llama-4-Scout-17B-16E': 'llama-4-scout',
    'Qwen3-235B-A22B-Thinking': 'qwen3-235b-a22b-thinking-jul-2025',
  },
  parts: {
    t1: { name: 'Term Interpretation', unit: '%', better: 'higher' },
    t2: { name: 'Fact QA', unit: '%', better: 'higher' },
    t3: { name: 'Historical Reasoning', unit: '%', better: 'higher' },
  },
  stats: {
    bleu: { name: 'BLEU', unit: 'score', better: 'higher' },
    rouge: { name: 'ROUGE', unit: 'score', better: 'higher' },
    bertscore: { name: 'BERTScore', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 9: Detailed results of different LLMs')[0]?.split('\f').at(-1);
    if (!section || !section.includes('Term Interpretation') || !section.includes('Historical Reasoning')) {
      throw new Error('Missing Table 9 in ProHist-Bench paper');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of section.split('\n')) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+((?:\d+\.\d+\s+){15}\d+\.\d+)\s*$/);
      if (!m) continue;
      const rawModel = m[1];
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 16) continue;
      let model = rawModel;
      let setting: string | undefined;
      if (
        rawModel === 'GPT-5.2-Thinking' ||
        rawModel === 'Gemini-3-Pro-Preview-Thinking' ||
        rawModel === 'DeepSeek-V3.2-Thinking' ||
        rawModel === 'Claude-Sonnet-4.5-Thinking' ||
        rawModel === 'GLM-4.6-Thinking' ||
        rawModel === 'Qwen3-14B-Thinking' ||
        rawModel === 'Qwen3-32B-Thinking'
      ) {
        model = rawModel.replace(/-Thinking$/, '');
        setting = 'Thinking';
      }
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: nums[15],
        metrics: {
          t1: nums[3],
          t2: nums[7],
          t3: nums[11],
          bleu: nums[12],
          rouge: nums[13],
          bertscore: nums[14],
        },
      });
    }
    return checked(rows, 17);
  },
};

export default board;
