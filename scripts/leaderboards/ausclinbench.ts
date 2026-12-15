import { cleanCell, pdfText, round, sliceBetween } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://arxiv.org/pdf/2610.31993';
const PAPER_URL = 'https://arxiv.org/abs/2610.31993';

const SLUG_MAP: Record<string, string> = {
  'DeepSeek V4 Flash': 'DeepSeek V4 Flash 0731',
  'Mistral Large': 'Mistral Large 2512',
  'Mistral Small': 'Mistral Small 2603',
  'Qwen 3.8 Max': 'Qwen 3.8 Max 0902',
};

export default {
  benchmark: 'ausclinbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  harnesses: 'system',
  terms: 'Static paper results from AusClinBench v1.4.1 (arXiv:2610.31993, Table 2).',
  stats: {
    chanceAdjusted: { name: 'Chance-Adjusted Accuracy', unit: '%', better: 'higher' },
    confidentError: { name: 'Confident Error Rate', unit: '%', better: 'lower' },
    declines: { name: 'Decline Rate', unit: '%', better: 'lower' },
    answeredAccuracy: { name: 'Accuracy on Answered Items', unit: '%', better: 'higher' },
  },
  headline:
    'Blind accuracy (%) with 95% confidence intervals across 137 Australian clinical guideline questions in Table 2 of the AusClinBench v1.4.1 paper (arXiv:2610.31993), with chance-adjusted accuracy, confident error rate, decline rate, and accuracy on answered items in stats. Higher is better. Exact model endpoints follow Appendix A, and the three October-route Anthropic runs executed via Claude Code carry the Claude Code harness.',
  aliases: {
    'GPT-6 Astra Pro': 'gpt-6-astra-pro',
    'GPT-6 Astra': 'gpt-6-astra',
    'Claude Fable 5.1': 'claude-fable-5-1',
    'Claude Opus 5': 'claude-opus-5',
    'Claude Fable 5': 'claude-fable-5',
    'Gemini 3.8 Flash': 'gemini-3-8-flash',
    'Kimi K3': 'kimi-k3',
    'Gemini 3.1 Pro Preview': 'gemini-3-1-pro',
    'GPT-5.6 Terra': 'gpt-5-6-terra',
    'Grok 4.5': 'grok-4-5',
    'Grok 4.6': 'grok-4-6',
    'GPT-5.6 Luna': 'gpt-5-6-luna',
    'Claude Opus 4.8': 'claude-opus-4-8',
    'Claude Sonnet 5': 'claude-sonnet-5',
    'DeepSeek V4 Pro 0813': 'deepseek-v4-pro-0813',
    'Gemini 3.5 Flash Lite': 'gemini-3-5-flash-lite',
    'DeepSeek V4 Pro': 'deepseek-v4-pro',
    'Kimi K2.6': 'kimi-k2-6',
    'DeepSeek V4 Flash 0731': 'deepseek-v4-flash-0731',
    'Mistral Large 2512': 'mistral-large-3',
    'Mistral Small 2603': 'mistral-small-4',
    'Llama 4 Maverick': 'llama-4-maverick',
    'Claude Opus 5.5': 'claude-opus-5-5',
    'Claude Sonnet 5.5': 'claude-sonnet-5-5',
    'Claude Haiku 5.5': 'claude-haiku-5-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+Lab\s+Run\s+Blind\s+95% CI/i,
      /Table 2\.\s*All figures are percentages/i,
      6000,
    );
    const rows: LeaderboardRow[] = [];
    const rowRe =
      /^\s*(.+?)\s{2,}(?:OpenAI|Anthropic|Google|Moonshot AI|xAI|DeepSeek|Alibaba|Mistral|Meta)\s+(Jul|Sep|Oct\*?)\s+(\d+\.\d+)\s+(\d+\.\d+)-(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+\d+\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const rawModel = cleanCell(m[1]);
      const runTag = m[2];
      const model = SLUG_MAP[rawModel] ?? rawModel;
      const score = round(Number(m[3]), 2);
      const low = round(Number(m[4]), 2);
      const high = round(Number(m[5]), 2);
      const chanceAdjusted = round(Number(m[6]), 2);
      const confidentError = round(Number(m[7]), 2);
      const declines = round(Number(m[8]), 2);
      const answeredAccuracy = round(Number(m[9]), 2);
      const isClaudeCode = runTag.includes('*') || /^Oct/i.test(runTag);
      rows.push({
        model,
        ...(isClaudeCode ? { harness: 'Claude Code' } : {}),
        score,
        low,
        high,
        metrics: {
          chanceAdjusted,
          confidentError,
          declines,
          answeredAccuracy,
        },
      });
    }
    if (rows.length !== 28) throw new Error(`ausclinbench: expected 28 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
