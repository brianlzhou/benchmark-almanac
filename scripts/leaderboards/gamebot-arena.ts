import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.378.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.acl-long.378/';

// Exact model checkpoints verified in Appendix A (lines 702-730 of 2025.acl-long.378.pdf)
const EXACT_SNAPSHOT: Record<string, string> = {
  'GPT-4o': 'gpt-4o-2024-05-13',
  'GPT-4o mini': 'gpt-4o-mini-2024-07-18',
  'GPT-4': 'gpt-4-1106-preview',
  'Gemini 1.5 Pro': 'gemini-1.5-pro-preview-0514',
  'Gemini 1.5 Flash': 'gemini-1.5-flash-preview-0514',
  'Gemini-Pro': 'gemini-1.0-pro-002',
  'Claude 3.5 Sonnet': 'claude-3-5-sonnet-20240620',
  'Claude 3 Sonnet': 'claude-3-sonnet-20240229',
  'Claude 3 Haiku': 'claude-3-haiku-20240307',
  'Reka Core': 'reka-core-20240415',
  'Reka Flash': 'Reka Flash (2024-09-04)',
  'LLaMA3.1-405b': 'Llama-3.1-405B-Instruct',
  'LLaMA3.1-70b': 'Llama-3.1-70B-Instruct',
  'LLaMA3.1-8b': 'Llama-3.1-8B-Instruct',
  'Mistral Nemo': 'mistral-nemo-2407',
};

export default {
  benchmark: 'gamebot-arena',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from GAMEBoT (ACL 2025, 2025.acl-long.378, Table 2), licensed under CC BY 4.0.',
  parts: {
    othello_o: { name: 'Othello Outcome', group: 'Outcome', unit: 'score' },
    othello_i: { name: 'Othello Intermediate', group: 'Intermediate', unit: 'score' },
    pong_o: { name: 'Pong Outcome', group: 'Outcome', unit: 'score' },
    pong_i: { name: 'Pong Intermediate', group: 'Intermediate', unit: 'score' },
    surround_o: { name: 'Surround Outcome', group: 'Outcome', unit: 'score' },
    surround_i: { name: 'Surround Intermediate', group: 'Intermediate', unit: 'score' },
    checkers_o: { name: 'Checkers Outcome', group: 'Outcome', unit: 'score' },
    checkers_i: { name: 'Checkers Intermediate', group: 'Intermediate', unit: 'score' },
    tictactoe_o: { name: 'TicTacToe Outcome', group: 'Outcome', unit: 'score' },
    tictactoe_i: { name: 'TicTacToe Intermediate', group: 'Intermediate', unit: 'score' },
    connect4_o: { name: 'Connect4 Outcome', group: 'Outcome', unit: 'score' },
    connect4_i: { name: 'Connect4 Intermediate', group: 'Intermediate', unit: 'score' },
    holdem_o: { name: 'Texas Holdem Outcome', group: 'Outcome', unit: 'score' },
    holdem_i: { name: 'Texas Holdem Intermediate', group: 'Intermediate', unit: 'score' },
    negotiation_o: { name: 'Negotiation v2 Outcome', group: 'Outcome', unit: 'score' },
    negotiation_i: { name: 'Negotiation v2 Intermediate', group: 'Intermediate', unit: 'score' },
    avg_outcome: { name: 'Average Outcome', group: 'Summary', unit: 'score' },
    avg_intermediate: { name: 'Average Intermediate', group: 'Summary', unit: 'score' },
  },
  aliases: {
    'gpt-4o-2024-05-13': 'gpt-4o-may-2024',
    'gpt-4o-mini-2024-07-18': 'gpt-4o-mini',
    'gpt-4-1106-preview': 'gpt-4-turbo-nov-2023',
    'gemini-1.5-pro-preview-0514': 'gemini-1-5-pro-may-2024',
    'gemini-1.5-flash-preview-0514': 'gemini-1-5-flash-may-2024',
    'gemini-1.0-pro-002': 'gemini-1-0-pro',
    'claude-3-5-sonnet-20240620': 'claude-3-5-sonnet',
    'claude-3-sonnet-20240229': 'claude-3-sonnet',
    'claude-3-haiku-20240307': 'claude-3-haiku',
    'reka-core-20240415': 'reka-core',
    'mistral-nemo-2407': 'mistral-nemo',
    'Llama-3.1-405B-Instruct': 'llama-3-1-405b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Othello\s+Pong\s+Surround\s+Checkers\s+TicTacToe/i,
      /Table 2:\s*Benchmarking results/i,
      5000,
    );
    const parsed = parsePdfRows(sec, {
      minNums: 18,
      maxNums: 19,
      skipRe: /^(?:LLMs|Othello|Random)/i,
    });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      if (r.nums.length !== 19) continue;
      const [
        othelloO,
        othelloI,
        pongO,
        pongI,
        surroundO,
        surroundI,
        checkersO,
        checkersI,
        tictactoeO,
        tictactoeI,
        connect4O,
        connect4I,
        holdemO,
        holdemI,
        negotiationO,
        negotiationI,
        avgO,
        avgI,
        avg,
      ] = r.nums;
      const metrics: Record<string, number> = {
        othello_o: othelloO,
        othello_i: othelloI,
        pong_o: pongO,
        pong_i: pongI,
        surround_o: surroundO,
        surround_i: surroundI,
        checkers_i: checkersI,
        tictactoe_o: tictactoeO,
        tictactoe_i: tictactoeI,
        connect4_o: connect4O,
        connect4_i: connect4I,
        holdem_o: holdemO,
        holdem_i: holdemI,
        negotiation_o: negotiationO,
        negotiation_i: negotiationI,
        avg_outcome: avgO,
        avg_intermediate: avgI,
      };
      if (Number.isFinite(checkersO)) metrics.checkers_o = checkersO;
      const mapped = EXACT_SNAPSHOT[r.label] ?? r.label;
      rows.push({
        model: guardSnapshot(mapped),
        score: avg,
        metrics,
      });
    }
    if (rows.length !== 17) throw new Error(`gamebot-arena: expected 17 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
