import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.acl-long.2033.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2506.05606';

export default {
  benchmark: 'opera-shopping',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from OPeRA (ACL Anthology 2026.acl-long.2033, Table 8), licensed under CC BY 4.0.',
  headline:
    'Exact-match next-action generation accuracy (%) under the full input setting on OPeRA-test (n = 902) from Table 8, paired with action type, click type, session outcome, and without-persona and without-rationale ablation accuracies in stats. Table 8 specifies Claude-3.7-Sonnet and Llama-3.3-70B-Instruct, while undated DeepSeek-R1 is guarded.',
  stats: {
    action_type_wf1: { name: 'Action Type Weighted F1', unit: '%', better: 'higher' },
    action_type_mf1: { name: 'Action Type Macro F1', unit: '%', better: 'higher' },
    click_type_wf1: { name: 'Click Type Weighted F1', unit: '%', better: 'higher' },
    outcome_acc: { name: 'Session Outcome Accuracy', unit: '%', better: 'higher' },
    outcome_wf1: { name: 'Session Outcome Weighted F1', unit: '%', better: 'higher' },
    wo_persona_acc: { name: 'Without Persona Accuracy', unit: '%', better: 'higher' },
    wo_rationale_acc: { name: 'Without Rationale Accuracy', unit: '%', better: 'higher' },
  },
  aliases: {
    'GPT-4.1': 'gpt-4-1',
    'Claude-3.7': 'claude-3-7-sonnet',
    'Llama-3.3': 'llama-3-3-70b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Action Gen\.\s+Action Type\s+Action Type\s+Click Type\s+Outcome\s+Outcome/i,
      /Table 8:\s*Evaluation of actions in next action prediction task/i,
      2500,
    );
    const rows: LeaderboardRow[] = [];
    let currentRow: LeaderboardRow | undefined;

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(GPT-4\.1|DeepSeek-R1|Claude-3\.7|Llama-3\.3|w\/o persona|w\/o rationale)\s+((?:\d+\.\d{2}\s+){5}\d+\.\d{2})\s*$/,
      );
      if (!m) continue;
      const label = m[1];
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (label === 'w/o persona') {
        if (currentRow?.metrics) currentRow.metrics.wo_persona_acc = nums[0];
        continue;
      }
      if (label === 'w/o rationale') {
        if (currentRow?.metrics) currentRow.metrics.wo_rationale_acc = nums[0];
        continue;
      }
      currentRow = {
        model: guardSnapshot(label),
        score: nums[0],
        metrics: {
          action_type_wf1: nums[1],
          action_type_mf1: nums[2],
          click_type_wf1: nums[3],
          outcome_acc: nums[4],
          outcome_wf1: nums[5],
        },
      };
      rows.push(currentRow);
    }

    if (rows.length !== 4) {
      throw new Error(`opera-shopping: expected 4 model rows in Table 8, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
