import { pdfText, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.acl-long.814.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.acl-long.814/';

const MODELS = [
  'GPT-4 (snapshot unspecified)',
  'YaRN-Mistral-7B-128K',
  'Kimi-Chat',
  'Claude 2',
  'Yi-6B-200K',
  'Yi-34B-200K',
  'ChatGLM3-6B-128K',
  'MiniCPM-2.4B-128K',
] as const;

const TASK_KEYS: Record<string, string> = {
  'Retrieve.PassKey': 'retrievePasskey',
  'Retrieve.Number': 'retrieveNumber',
  'Retrieve.KV': 'retrieveKv',
  'En.Sum': 'enSum',
  'En.QA': 'enQa',
  'En.MC': 'enMc',
  'En.Dia': 'enDia',
  'Zh.QA': 'zhQa',
  'Code.Debug': 'codeDebug',
  'Code.Run': 'codeRun',
  'Math.Calc': 'mathCalc',
  'Math.Find': 'mathFind',
};

export default {
  benchmark: 'infinitebench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from InfiniteBench (ACL Anthology 2024.acl-long.814, Table 3), licensed under CC BY 4.0.',
  parts: {
    retrievePasskey: { name: 'Retrieve.PassKey', group: 'Retrieval', unit: '%', better: 'higher' },
    retrieveNumber: { name: 'Retrieve.Number', group: 'Retrieval', unit: '%', better: 'higher' },
    retrieveKv: { name: 'Retrieve.KV', group: 'Retrieval', unit: '%', better: 'higher' },
    enSum: { name: 'En.Sum', group: 'English', unit: '%', better: 'higher' },
    enQa: { name: 'En.QA', group: 'English', unit: '%', better: 'higher' },
    enMc: { name: 'En.MC', group: 'English', unit: '%', better: 'higher' },
    enDia: { name: 'En.Dia', group: 'English', unit: '%', better: 'higher' },
    zhQa: { name: 'Zh.QA', group: 'Chinese', unit: '%', better: 'higher' },
    codeDebug: { name: 'Code.Debug', group: 'Code', unit: '%', better: 'higher' },
    codeRun: { name: 'Code.Run', group: 'Code', unit: '%', better: 'higher' },
    mathCalc: { name: 'Math.Calc', group: 'Math', unit: '%', better: 'higher' },
    mathFind: { name: 'Math.Find', group: 'Math', unit: '%', better: 'higher' },
  },
  headline:
    'Average score (%) across all 12 long-context tasks in Table 3 of the InfiniteBench paper (ACL Anthology 2024.acl-long.814), with all 12 individual tasks in parts. Higher is better. Long-context extended open-weight checkpoints retain their context-length suffixes per Section 4 footnotes, and undated GPT-4 is guarded.',
  aliases: {
    'Claude 2': 'claude-2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Task\s+GPT-4\s+YaRN-Mistral/i, /Table 3:\s*Main results/i, 3500);
    const metricsByIdx: Record<string, number>[] = MODELS.map(() => ({}));
    let averages: number[] | null = null;

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z.]+)\s+((?:\d+\.\d+\s+){7}\d+\.\d+)\s*$/);
      if (!m) continue;
      const task = m[1].trim();
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== MODELS.length) continue;
      if (task === 'Average') {
        averages = nums;
      } else if (TASK_KEYS[task]) {
        const key = TASK_KEYS[task];
        nums.forEach((v, i) => {
          metricsByIdx[i][key] = v;
        });
      }
    }
    if (!averages) throw new Error('infinitebench: Average row not found in Table 3');
    return MODELS.map((model, i) => ({
      model,
      score: averages![i],
      metrics: metricsByIdx[i],
    }));
  },
} satisfies Leaderboard;
