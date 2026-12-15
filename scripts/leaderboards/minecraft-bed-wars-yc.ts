// YC Labs and Olam Labs, Agents in Games, Minecraft, Bed Wars, first paragraph. The nine games are separate from Civ50 and Mindustry.
// The Minecraft introduction links yc-software/minecraft-agent-harness. See also its README, Bed Wars example.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://labs.ycombinator.com/projects/games/";

const board: Leaderboard = {
  benchmark: "minecraft-bed-wars-yc",
  url: "https://labs.ycombinator.com/projects/games/#bed-wars",
  feed,
  static: 'paper',
  terms: "The authors publish this table for public reading. Only attributed numerical results are extracted.",
  headline: "Wins in all nine 45-minute Minecraft Bed Wars games. Each team ran ten agents with the same model on YC’s Minecraft harness.",
  aliases: { "GPT 6.1 Sol": "gpt-6-1-sol" },
  reference: ["minecraft-agent-harness"],
  async fetch(): Promise<LeaderboardRow[]> {
    const page = await fetchText(feed);
    const section = page.match(/<h3 id="bed-wars">Bed Wars<\/h3>\s*<p>(.*?)<\/p>/s)?.[1];
    const result = section?.match(/^We ran nine 45-minute games of Bed Wars\. The teams were 10 (Claude Opus 5\.5) agents against 10 (GPT 6\.1 Sol) agents with the instruction: &quot;win the game\.&quot; GPTs won our series (\d+)–(\d+),/);
    if (!result || !page.includes('github.com/yc-software/minecraft-agent-harness')) throw Error('Bed Wars setup or result changed');
    const [,claude,gpt,gptWins,claudeWins] = result;
    if (Number(gptWins) + Number(claudeWins) !== 9 || Number(gptWins) <= Number(claudeWins)) throw Error('Inconsistent Bed Wars series');
    const team = { harness: 'minecraft-agent-harness', setting: '10 agents per team, 45 minutes per game' };
    return checkedRows([
      { model: claude, score: Number(claudeWins), ...team },
      { model: gpt, score: Number(gptWins), ...team },
    ], 2, 'Minecraft Bed Wars');
  },
};
export default board;
