// Math23K on MathEval (matheval.ai). Discovers the site's hashed script bundle from the leaderboard
// HTML and reads its embedded model records strictly as data (never executed). Scales math23k fraction to %.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const URL = 'https://matheval.ai/en/leaderboard/';

/** Linearly extract top-level `{...}` object literals from the leaderboard array without backtracking. */
function extractModelObjects(js: string): string[] {
  const anchor = js.indexOf('math23k:');
  if (anchor < 0) return [];
  const startArr = js.lastIndexOf('[', anchor);
  if (startArr < 0) return [];

  const objects: string[] = [];
  let depth = 0;
  let objStart = -1;
  let inStr: string | null = null;
  for (let i = startArr + 1; i < js.length; i++) {
    const ch = js[i];
    if (inStr) {
      if (ch === '\\') { i++; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") { inStr = ch; continue; }
    if (ch === '{') {
      if (depth === 0) objStart = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && objStart >= 0) {
        objects.push(js.slice(objStart, i + 1));
        objStart = -1;
      }
    } else if (ch === ']' && depth === 0) {
      break;
    }
  }
  return objects;
}

const board: Leaderboard = {
  benchmark: 'math23k',
  host: 'MathEval',
  url: URL,
  feed: `${URL} (embedded MathEval leaderboard dataset, math23k field)`,
  terms: 'MathEval publishes this public leaderboard at matheval.ai. The almanac credits and links MathEval.',
  headline: 'Accuracy (%) on Math23K from the MathEval benchmark leaderboard.',
  aliases: {
    'Qwen15-110B-Chat': 'qwen1-5-110b',
    'LLama-3-70B-Instruct': 'llama-3-70b',
    'LLama-3-8B-Instruct': 'llama-3-8b',
    'LLaMa2-7B-chat': 'llama-2-7b',
    'LLaMa2-13B-chat': 'llama-2-13b',
    'LLaMa2-70B-chat': 'llama-2-70b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const scriptPath = html.match(/\/js\/script\.min\.[^"'\s]+\.js/)?.[0];
    if (!scriptPath) throw new Error('MathEval leaderboard script link missing');
    const js = await fetchText(`https://matheval.ai${scriptPath}`);
    const objects = extractModelObjects(js);

    const rows: LeaderboardRow[] = [];
    for (const obj of objects) {
      const name = obj.match(/\bname\s*:\s*"([^"]+)"/)?.[1]?.trim();
      const scoreStr = obj.match(/\bmath23k\s*:\s*(-?(?:\d+\.\d+|\.\d+|\d+))/)?.[1];
      if (!name || !scoreStr) continue;
      const val = Number(scoreStr);
      if (!Number.isFinite(val)) continue;
      const score = val <= 1 ? val * 100 : val;
      const rawDate = obj.match(/\bdate\s*:\s*"(\d{4})\/(\d{2})\/(\d{2})"/)?.slice(1);
      const date = rawDate ? `${rawDate[0]}-${rawDate[1]}-${rawDate[2]}` : undefined;
      rows.push({
        model: name,
        score,
        ...(date ? { date } : {}),
      });
    }
    if (rows.length < 20) throw new Error(`Expected at least 20 Math23K rows on MathEval, got ${rows.length}`);
    return rows;
  },
};
export default board;
