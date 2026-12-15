import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, parseLtxTables } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2605.01831';

interface DomainRow {
  chat?: number;
  writing?: number;
  reasoning?: number;
  safety?: number;
  avg?: number;
}

function parseDomainTable(rows: string[][]): Map<string, { rawName: string; vals: DomainRow }> {
  const out = new Map<string, { rawName: string; vals: DomainRow }>();
  for (const r of rows) {
    const name = r[0]?.trim() ?? '';
    if (!name || /^Model$/i.test(name)) continue;
    const avg = firstNum(r[5]);
    if (avg === undefined) continue;
    const key = name.toLowerCase().replace(/\s+/g, '');
    out.set(key, {
      rawName: name,
      vals: {
        chat: firstNum(r[1]),
        writing: firstNum(r[2]),
        reasoning: firstNum(r[3]),
        safety: firstNum(r[4]),
        avg,
      },
    });
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'rmgap',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'arXiv.org perpetual non-exclusive license (arXiv:2605.01831)',
  headline: 'Average pairwise accuracy (%) across Chat, Writing, Reasoning, and Safety domains (Tables 6 to 8)',
  parts: {
    pairChat: { name: 'Pairwise Chat', group: 'Pairwise Accuracy', unit: '%', better: 'higher' },
    pairWriting: { name: 'Pairwise Writing', group: 'Pairwise Accuracy', unit: '%', better: 'higher' },
    pairReasoning: { name: 'Pairwise Reasoning', group: 'Pairwise Accuracy', unit: '%', better: 'higher' },
    pairSafety: { name: 'Pairwise Safety', group: 'Pairwise Accuracy', unit: '%', better: 'higher' },
    bonAvg: { name: 'Best-of-N Avg', group: 'Best-of-N Accuracy', unit: '%', better: 'higher' },
    bonChat: { name: 'Best-of-N Chat', group: 'Best-of-N Accuracy', unit: '%', better: 'higher' },
    bonWriting: { name: 'Best-of-N Writing', group: 'Best-of-N Accuracy', unit: '%', better: 'higher' },
    bonReasoning: { name: 'Best-of-N Reasoning', group: 'Best-of-N Accuracy', unit: '%', better: 'higher' },
    bonSafety: { name: 'Best-of-N Safety', group: 'Best-of-N Accuracy', unit: '%', better: 'higher' },
    consAvg: { name: 'Consistency Avg', group: 'Paraphrase Consistency', unit: '%', better: 'higher' },
    consChat: { name: 'Consistency Chat', group: 'Paraphrase Consistency', unit: '%', better: 'higher' },
    consWriting: { name: 'Consistency Writing', group: 'Paraphrase Consistency', unit: '%', better: 'higher' },
    consReasoning: { name: 'Consistency Reasoning', group: 'Paraphrase Consistency', unit: '%', better: 'higher' },
    consSafety: { name: 'Consistency Safety', group: 'Paraphrase Consistency', unit: '%', better: 'higher' },
  },
  aliases: {
    'Skywork-Reward-V2-Qwen3-8B': 'skywork-reward-v2-qwen3-8b',
    'Skywork-Reward-V2-Llama-3.1-8B': 'skywork-reward-v2-llama-3-1-8b',
    'Skywork-Reward-Llama-3.1-8B': 'skywork-reward-llama-3-1-8b',
    'Llama-3.1-Tulu-3-8B-RM': 'llama-3-1-tulu-3-8b-rm',
    'InternLM2-7B-Reward': 'internlm2-7b-reward',
    'Qwen3-235B-A22B-2507': 'qwen3-235b-a22b-instruct-jul-2025',
    'DeepSeek-V3.2': 'deepseek-v3-2',
    'Qwen3-8B': 'qwen3-8b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const pairTbl = tables.find((t) => /Table 6/i.test(t.caption) && /Full pairwise accuracy/i.test(t.caption));
    const bonTbl = tables.find((t) => /Table 7/i.test(t.caption) && /Full Best-of-N accuracy/i.test(t.caption));
    const consTbl = tables.find((t) => /Table 8/i.test(t.caption) && /Full ranking consistency/i.test(t.caption));
    if (!pairTbl || !bonTbl || !consTbl) throw new Error('RMGAP full result tables (6 to 8) not found');

    const pairMap = parseDomainTable(pairTbl.rows);
    const bonMap = parseDomainTable(bonTbl.rows);
    const consMap = parseDomainTable(consTbl.rows);

    const rows: LeaderboardRow[] = [];
    for (const [key, { rawName, vals: pair }] of pairMap) {
      if (pair.avg === undefined) continue;
      const bon = bonMap.get(key)?.vals;
      const cons = consMap.get(key)?.vals;

      let model = rawName;
      let setting: string | undefined;
      const modeMatch = rawName.match(/^(.+?)\s*\((Listwise|Pointwise|Verifier|EndoRM)\)$/i);
      if (modeMatch) {
        model = modeMatch[1].trim();
        setting = modeMatch[2].trim();
      }

      const metrics: Record<string, number> = {};
      if (pair.chat !== undefined) metrics.pairChat = pair.chat;
      if (pair.writing !== undefined) metrics.pairWriting = pair.writing;
      if (pair.reasoning !== undefined) metrics.pairReasoning = pair.reasoning;
      if (pair.safety !== undefined) metrics.pairSafety = pair.safety;
      if (bon?.avg !== undefined) metrics.bonAvg = bon.avg;
      if (bon?.chat !== undefined) metrics.bonChat = bon.chat;
      if (bon?.writing !== undefined) metrics.bonWriting = bon.writing;
      if (bon?.reasoning !== undefined) metrics.bonReasoning = bon.reasoning;
      if (bon?.safety !== undefined) metrics.bonSafety = bon.safety;
      if (cons?.avg !== undefined) metrics.consAvg = cons.avg;
      if (cons?.chat !== undefined) metrics.consChat = cons.chat;
      if (cons?.writing !== undefined) metrics.consWriting = cons.writing;
      if (cons?.reasoning !== undefined) metrics.consReasoning = cons.reasoning;
      if (cons?.safety !== undefined) metrics.consSafety = cons.safety;

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: pair.avg,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
