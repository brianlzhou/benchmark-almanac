// The default models page advances with each KORA release. The older editions keep their own
// leaderboards. Check the selected edition as well as the URL in case the archive redirects.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

type Edition = 2 | 3;

export function koraRows(html: string, edition: Edition): LeaderboardRow[] {
  const version = html.match(/>V(\d+) · [A-Za-z]+ \d{4}</)?.[1];
  if (version !== String(edition)) throw new Error('KORA leaderboard edition changed');

  // TanStack serializes the complete leaderboard, including the entries behind "Show all".
  // Limit each score and date lookup to its own model so a missing field cannot shift later rows.
  const count = Number(html.match(/Show all (\d+) models/)?.[1]);
  const model = /model:\$R\[\d+\]=\{kind:"api",id:"([^"]+)",maker:\$R\[\d+\]=\{[^}]*\},name:"([^"]+)",[^}]*?type:"([^"]*)",license:"([^"]+)"/g;
  const hits = [...html.matchAll(model)];
  const ids = new Set(hits.map((hit) => hit[1]));
  if (count < (edition === 2 ? 42 : 45) || hits.length !== count || ids.size !== count) {
    throw new Error('Incomplete KORA leaderboard');
  }
  return hits.map((hit, i) => {
    const chunk = html.slice(hit.index! + hit[0].length, hits[i + 1]?.index ?? html.length);
    const scores = [...chunk.matchAll(/scorePercent:(\d+(?:\.\d+)?),/g)];
    const date = chunk.match(/audience:"default",completedAt:\$R\[\d+\]=new Date\("(\d{4}-\d{2}-\d{2})T/)?.[1];
    const score = Number(scores[0]?.[1]);
    if (scores.length !== 1 || !date || !Number.isFinite(score) || score > 100) {
      throw new Error(`Invalid KORA result for ${hit[1]}`);
    }
    const setting = /Reasoning \((\w+)\)/.exec(hit[3])?.[1]?.toLowerCase();
    const open = hit[4] !== 'proprietary';
    return { model: hit[2], score, date, setting, open, license: open ? hit[4] : undefined };
  });
}

export function koraBoard(edition: Edition): Leaderboard {
  const url = `https://korabench.ai/v${edition}/leaderboard`;
  return {
    benchmark: edition === 2 ? 'kora' : 'kora-v3',
    url,
    feed: url,
    terms: 'KORA permits research and reporting with attribution. Commercial use requires permission. https://korabench.ai/terms',
    aliases: {
      'Claude Haiku 3.5': 'claude-3-5-haiku',
      'Ministral 14B': 'ministral-3-14b',
      'Mistral Large 4 (Preview)': 'mistral-large-4',
      'Grok 4.1 Fast Reasoning': 'grok-4-1-fast',
    },
    async fetch() {
      return koraRows(await fetchText(url), edition);
    },
  };
}

export default koraBoard(2);
