// LogicKor evaluates multi-turn Korean reasoning across six categories on a 1 to 10 LLM judge scale.
// Reads official evaluated default.jsonl files directly from the archived instructkr/LogicKor repository tarball.
import { gunzipSync } from 'node:zlib';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { guardW4Snapshot, round, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://github.com/instructkr/LogicKor';
const FEED = 'https://codeload.github.com/instructkr/LogicKor/tar.gz/refs/heads/main';

const CAT_MAP: Record<string, string> = {
  '추론(Reasoning)': 'reasoning',
  '수학(Math)': 'math',
  '글쓰기(Writing)': 'writing',
  '코딩(Coding)': 'coding',
  '문법(Grammar)': 'grammar',
  '이해(Understanding)': 'understanding',
};

interface JudgeItem {
  category?: string;
  query_single?: { judge_score?: number };
  query_multi?: { judge_score?: number };
}

function parsePaxPath(buf: Buffer): string | undefined {
  const text = buf.toString('utf8');
  for (const line of text.split('\n')) {
    const sp = line.indexOf(' ');
    if (sp < 0) continue;
    const kv = line.slice(sp + 1);
    if (kv.startsWith('path=')) return kv.slice(5);
  }
  return undefined;
}

const board: Leaderboard = {
  benchmark: 'logickor',
  url: URL,
  feed: FEED,
  terms: 'Public official LogicKor evaluation repository published by instructkr with upstream terms applying.',
  parts: {
    reasoning: { name: 'Reasoning', group: 'Category' },
    math: { name: 'Math', group: 'Category' },
    writing: { name: 'Writing', group: 'Category' },
    coding: { name: 'Coding', group: 'Category' },
    grammar: { name: 'Grammar', group: 'Category' },
    understanding: { name: 'Understanding', group: 'Category' },
  },
  stats: {
    singleTurn: { name: 'Single-turn', unit: 'score', better: 'higher', note: 'Mean judge rating on first-turn prompts (1 to 10 scale).' },
    multiTurn: { name: 'Multi-turn', unit: 'score', better: 'higher', note: 'Mean judge rating on follow-up prompts (1 to 10 scale).' },
  },
  aliases: {
    'mistralai/Mistral-Nemo-Instruct-2407': 'mistral-nemo',
    'google/gemma-7b-it': 'gemma-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = Buffer.from(await fetchBytes(FEED, {}, 3, 120_000));
    const tar = gunzipSync(raw, { maxOutputLength: 256 * 1024 * 1024 });
    const rows: LeaderboardRow[] = [];

    let paxPath: string | undefined;
    for (let offset = 0; offset + 512 <= tar.length; ) {
      const h = tar.subarray(offset, offset + 512);
      if (h.every((b) => b === 0)) break;
      const typeFlag = String.fromCharCode(h[156]);
      const nameField = h.subarray(0, 100).toString('utf8').split('\0')[0];
      const prefixField = h.subarray(345, 500).toString('utf8').split('\0')[0];
      const sizeStr = h.subarray(124, 136).toString('utf8').replace(/\0/g, '').trim();
      const size = parseInt(sizeStr, 8);
      if (!Number.isFinite(size) || size < 0 || offset + 512 + size > tar.length) {
        throw new Error('LogicKor: invalid tar member header');
      }
      const body = tar.subarray(offset + 512, offset + 512 + size);
      offset += 512 + Math.ceil(size / 512) * 512;

      if (typeFlag === 'x') {
        paxPath = parsePaxPath(body);
        continue;
      }
      const fullPath = paxPath ?? (prefixField ? `${prefixField}/${nameField}` : nameField);
      paxPath = undefined;

      const m = fullPath.match(/^[^/]+\/evaluated\/(.+)\/default\.jsonl$/);
      if (!m) continue;
      const rawModel = m[1];
      const lines = body.toString('utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).filter(Boolean);

      const singleAll: number[] = [];
      const multiAll: number[] = [];
      const catScores = new Map<string, number[]>();

      for (const line of lines) {
        const item = JSON.parse(line) as JudgeItem;
        const s1 = Number(item.query_single?.judge_score);
        const s2 = Number(item.query_multi?.judge_score);
        if (!Number.isFinite(s1) || !Number.isFinite(s2)) continue;
        singleAll.push(s1);
        multiAll.push(s2);
        const catKey = item.category ? CAT_MAP[item.category] : undefined;
        if (catKey) {
          const list = catScores.get(catKey) ?? [];
          list.push((s1 + s2) / 2);
          catScores.set(catKey, list);
        }
      }
      if (singleAll.length < 30) continue;

      const avgSingle = singleAll.reduce((a, b) => a + b, 0) / singleAll.length;
      const avgMulti = multiAll.reduce((a, b) => a + b, 0) / multiAll.length;
      const overall = (avgSingle + avgMulti) / 2;

      const metrics: Record<string, number> = {
        singleTurn: round(avgSingle, 2),
        multiTurn: round(avgMulti, 2),
      };
      for (const [k, vals] of catScores) {
        if (vals.length) metrics[k] = round(vals.reduce((a, b) => a + b, 0) / vals.length, 2);
      }

      const model = /^CohereForAI\/c4ai-command-r-plus$/i.test(rawModel)
        ? 'Command R+ (April 2024)'
        : guardW4Snapshot(rawModel);
      rows.push({
        model,
        score: round(overall, 2),
        metrics,
      });
    }
    return verifyRows(rows, 40, 'LogicKor');
  },
};

export default board;
