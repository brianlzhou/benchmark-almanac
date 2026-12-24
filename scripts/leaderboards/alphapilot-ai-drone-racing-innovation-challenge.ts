import type { Leaderboard, LeaderboardRow } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const REPORT = 'https://repository.tudelft.nl/file/File_0bcbaec1-8f1b-458a-a68f-0451cec86df5#page=48';
const TEAM = 'https://mavlab.tudelft.nl/mavlab-wins-the-alpha-pilot-challenge/';
const LEAGUE = 'https://www.prnewswire.com/news-releases/lockheed-martin--drone-racing-league-announce-ai-robotic-racing-circuit-champions-give-team-1-million-cash-prize-for-fastest-autonomous-racing-drone-300971338.html';

// Figure 2.18, printed p. 34. Only two systems reached Finish. Three reached a gate and four had no time.
// Both times come directly from the standings. The league and team announcements cross-check the winner and gap.
export function alphaPilotRows(league: string, team: string): LeaderboardRow[] {
  const press = text(league), lab = text(team);
  if (!press.includes('winning AlphaPilot team of the 2019 Artificial Intelligence Robotic Racing') ||
      !press.includes("AIRR Championship, Team MAVLab") || !press.includes('top finishing-time of 12 seconds') ||
      !lab.includes('MAVLab wins the AlphaPilot AI challenge') || !lab.includes('Austin, Texas, on Friday December 6') ||
      !lab.includes('first runner up, the Robotics and Perception group from the University of Zürich, being only 3 seconds slower')) {
    throw new Error('Review the 2019 AlphaPilot championship standings');
  }
  return [
    { model: 'MAVLab', score: 12, date: '2019-12-06', link: REPORT },
    { model: 'UZH RPG', score: 15, date: '2019-12-06', link: REPORT },
  ];
}

const board: Leaderboard = {
  benchmark: 'alphapilot-ai-drone-racing-innovation-challenge',
  url: REPORT,
  feed: LEAGUE,
  static: 'paper',
  aliasesOnly: true,
  terms: 'TU Delft published the 2019 AIRR standings in Figure 2.18. The Drone Racing League and MAVLab published race summaries.',
  headline: 'Seconds to finish the 74-meter championship course in Austin. Two of nine autonomous systems finished. Lower is better.',
  async fetch() {
    const [league, team] = await Promise.all([fetchText(LEAGUE), fetchText(TEAM)]);
    return alphaPilotRows(league, team);
  },
};
export default board;
