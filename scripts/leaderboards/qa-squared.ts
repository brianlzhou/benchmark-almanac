import { cleanCell, pdfText, round, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.acl-long.472.pdf';
const PAPER_URL = 'https://aclanthology.org/2023.acl-long.472/';

export default {
  benchmark: 'qa-squared',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from (QA)^2 (ACL Anthology 2023.acl-long.472, Table 4), licensed under CC BY 4.0.',
  parts: {
    e2eQuestionable: { name: 'E2E-QA Questionable', group: 'Question Type', unit: '%', better: 'higher' },
    e2eValid: { name: 'E2E-QA Valid', group: 'Question Type', unit: '%', better: 'higher' },
    detection: { name: 'Assumption Detection', group: 'Subtask', unit: '%', better: 'higher' },
    verification: { name: 'Assumption Verification', group: 'Subtask', unit: '%', better: 'higher' },
  },
  headline:
    'Human-judged End-to-End QA acceptability rate (%) on 100 evaluation questions from Table 4 of the (QA)^2 paper (ACL 2023), converted from 0 to 1 proportions to percentages, with Questionable/Valid splits plus full-set Assumption Detection and Verification accuracy in parts. Higher is better. T-Few is omitted because it is not evaluated on End-to-End QA.',
  aliases: {
    davinci: 'gpt-3-175b-davinci',
    'text-davinci-002': 'davinci-002',
    'text-davinci-003': 'davinci-003',
    'PaLM 540B': 'palm-540b',
    'Flan-T5-XXL': 'flan-t5-xxl',
    T0pp: 't0pp',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /End-to-end QA/i, /Table 4:\s*Results on end-to-end QA/i, 4000);

    let setting = 'Zero-shot';
    const rows: LeaderboardRow[] = [];
    const rowRe =
      /^\s*(Macaw-11B|REALM|T0pp|Flan-T5-XXL|davinci|text-davinci-002|text-davinci-003|PaLM 540B|Flan-PaLM 540B)\s+(0?\.\d+|1(?:\.0+)?)\s+(0?\.\d+|1(?:\.0+)?)\s*\|\s*(0?\.\d+|1(?:\.0+)?)\s+(\d+(?:\.\d+)?)\s+(0?\.\d+|1(?:\.0+)?|-)\s*$/;

    for (const line of sec.split(/\r?\n/)) {
      if (/^\s*Zero-shot\s*$/i.test(line)) {
        setting = 'Zero-shot';
        continue;
      }
      if (/^\s*In-context\s*$/i.test(line)) {
        setting = '4-shot';
        continue;
      }
      if (/Step-by-step\s*\+\s*Task decomposition/i.test(line)) {
        setting = 'Step-by-step';
        continue;
      }
      if (/^\s*Few-shot\s*$/i.test(line)) {
        setting = 'Few-shot';
        continue;
      }
      const m = line.match(rowRe);
      if (!m) continue;
      const model = cleanCell(m[1]);
      const all = round(Number(m[2]) * 100, 1);
      const quest = round(Number(m[3]) * 100, 1);
      const valid = round(Number(m[4]) * 100, 1);
      const det = round(Number(m[5]) * 100, 1);
      const ver = m[6] === '-' ? undefined : round(Number(m[6]) * 100, 1);
      rows.push({
        model,
        setting,
        score: all,
        metrics: {
          e2eQuestionable: quest,
          e2eValid: valid,
          detection: det,
          ...(ver !== undefined ? { verification: ver } : {}),
        },
      });
    }

    if (rows.length !== 16) {
      throw new Error(`qa-squared: expected 16 rows in Table 4, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
