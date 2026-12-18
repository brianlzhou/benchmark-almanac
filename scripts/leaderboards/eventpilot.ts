import type { Leaderboard } from './types.ts';
import { eventPilotFeed, eventPilotRows } from '../lib/boards/eventpilot.ts';
import { fetchText } from '../lib/util.ts';

const board: Leaderboard = {
  benchmark: 'eventpilot', url: eventPilotFeed + '#leaderboard', feed: eventPilotFeed,
  terms: 'The authors publish both result tabs on their public project page. The site has no robots.txt file.',
  headline: 'Test Avg. measures accuracy on the balanced test set across six question families. The three imaging conditions belong to a separate evaluation set.',
  // Reference 69 identifies the exact MiniCPM checkpoint. The paper leaves GPT-6.1 unspecified.
  aliases: { 'MiniCPM-V-4.7': 'minicpm-v-4-7-35b-a3b' },
  parts: {
    clean: { name: 'Clean', group: 'Evaluation set' },
    realAdv: { name: 'Real adverse', group: 'Evaluation set' },
    degraded: { name: 'Degraded', group: 'Evaluation set' },
    motion2d: { name: '2D object motion', group: 'Test set' },
    state3d: { name: '3D object state', group: 'Test set' },
    interaction: { name: 'Ego motion and interaction', group: 'Test set' },
    traffic: { name: 'Traffic events', group: 'Test set' },
    planning: { name: 'Ego planning', group: 'Test set',
      note: 'ReCogDrive, Alpamayo2 and EventGPT-Plus did not follow the required JSON format.' },
    hardToSee: { name: 'Hard-to-see targets', group: 'Test set' },
  },
  fetch() {
    return eventPilotRows(url => fetchText(url, { redirect: 'error' }, 1));
  },
};
export default board;
