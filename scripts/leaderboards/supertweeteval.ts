import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.findings-emnlp.838.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2310.14757';

const LEFT_TASKS = ['tempowic', 'tweet_emotion', 'tweet_hate', 'tweet_intimacy', 'tweet_qa'] as const;
const RIGHT_TASKS = ['tweet_nerd', 'tweet_qg', 'tweet_sentiment', 'tweet_sim', 'tweet_topic'] as const;

export default {
  benchmark: 'supertweeteval',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from SuperTweetEval (EMNLP 2023 Findings, Table 4), licensed under CC BY 4.0.',
  parts: {
    zero_shot_avg: { name: 'Zero-Shot Average', group: 'Prompting Setting', unit: 'score', better: 'higher' },
    tempowic: { name: 'TempoWiC (Few-Shot)', group: 'Tasks', unit: 'score', better: 'higher' },
    tweet_emotion: { name: 'TweetEmotion (Few-Shot)', group: 'Tasks', unit: 'score', better: 'higher' },
    tweet_hate: { name: 'TweetHate (Few-Shot)', group: 'Tasks', unit: 'score', better: 'higher' },
    tweet_intimacy: { name: 'TweetIntimacy (Few-Shot)', group: 'Tasks', unit: 'score', better: 'higher' },
    tweet_qa: { name: 'TweetQA (Few-Shot)', group: 'Tasks', unit: 'score', better: 'higher' },
    tweet_nerd: { name: 'TweetNERD (Few-Shot)', group: 'Tasks', unit: 'score', better: 'higher' },
    tweet_qg: { name: 'TweetQG (Few-Shot)', group: 'Tasks', unit: 'score', better: 'higher' },
    tweet_sentiment: { name: 'TweetSentiment (Few-Shot)', group: 'Tasks', unit: 'score', better: 'higher' },
    tweet_sim: { name: 'TweetSim (Few-Shot)', group: 'Tasks', unit: 'score', better: 'higher' },
    tweet_topic: { name: 'TweetTopic (Few-Shot)', group: 'Tasks', unit: 'score', better: 'higher' },
  },
  headline:
    'Plain mean of few-shot task scores (0 to 100 scale) across all 10 uniformly evaluated SuperTweetEval tasks in Table 4 of the EMNLP 2023 Findings paper, with the zero-shot 10-task mean and per-task few-shot scores in parts. Higher is better. Fine-tuning Table 3 is excluded because encoder and seq2seq models omit different tasks. Undated ChatGPT is guarded.',
  aliases: {
    'Flan-T5-XXL': 'flan-t5-xxl',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model\s+Zero-shot\s+Few-shot\s+Model\s+Zero-shot\s+Few-shot/i, /Table 4:/i, 5000);

    const models = ['Flan-T5-XL', 'Flan-T5-XXL', 'OPT-IML-1.3B', 'text-ada-001', guardSnapshot('GPT-3.5-Turbo')];
    const modelRes: [RegExp, number][] = [
      [/FlanT5XL/i, 0],
      [/FlanT5XXL/i, 1],
      [/OPT-IML1\.3B/i, 2],
      [/text-ada-001/i, 3],
      [/chat-gpt-3\.5-turbo/i, 4],
    ];

    const zsByModel: number[][] = models.map(() => []);
    const fsByModel: Record<string, number>[] = models.map(() => ({}));
    const taskCountByModel: number[] = models.map(() => 0);

    const pairRe = /(FlanT5XXL|FlanT5XL|OPT-IML1\.3B|text-ada-001|chat-gpt-3\.5-turbo[∗*]?)\s+(\d+\.\d+)\s+(\d+\.\d+)/gi;
    for (const line of sec.split(/\r?\n/)) {
      const matches = [...line.matchAll(pairRe)];
      if (matches.length !== 2) continue;
      for (let side = 0; side < 2; side++) {
        const [, rawName, zsStr, fsStr] = matches[side];
        const entry = modelRes.find(([re]) => re.test(rawName));
        if (!entry) continue;
        const mIdx = entry[1];
        const taskIdx = side === 0 ? taskCountByModel[mIdx] : taskCountByModel[mIdx] - 1;
        const taskKey = side === 0 ? LEFT_TASKS[taskIdx] : RIGHT_TASKS[taskIdx];
        if (!taskKey) throw new Error(`supertweeteval: extra task row for ${models[mIdx]}`);
        zsByModel[mIdx].push(Number(zsStr));
        fsByModel[mIdx][taskKey] = Number(fsStr);
        if (side === 0) taskCountByModel[mIdx]++;
      }
    }

    const rows: LeaderboardRow[] = models.map((model, i) => {
      const fsVals = Object.values(fsByModel[i]);
      if (fsVals.length !== 10 || zsByModel[i].length !== 10) {
        throw new Error(`supertweeteval: expected 10 tasks for ${model}, got fs=${fsVals.length} zs=${zsByModel[i].length}`);
      }
      const fsAvg = round(fsVals.reduce((a, b) => a + b, 0) / 10, 2);
      const zsAvg = round(zsByModel[i].reduce((a, b) => a + b, 0) / 10, 2);
      return {
        model,
        score: fsAvg,
        metrics: {
          zero_shot_avg: zsAvg,
          ...fsByModel[i],
        },
      };
    });
    return rows;
  },
} satisfies Leaderboard;
