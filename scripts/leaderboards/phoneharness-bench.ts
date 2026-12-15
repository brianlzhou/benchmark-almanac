import type { Leaderboard, LeaderboardRow } from './types.ts';
import { numberCell, paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { verifiedFigure } from '../lib/boards/verified-ltx-result.ts';

const URL = 'https://arxiv.org/html/2606.14832';
function percent(value: string): number {
  if (!value.endsWith('%')) throw new Error('Expected a PhoneHarness percentage');
  return numberCell(value.slice(0, -1));
}

const board: Leaderboard = {
  benchmark: 'phoneharness-bench',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: PAPER_TERMS,
  harnesses: 'system',
  headline: 'Table 4 gives the pass rate on 124 annotated tasks. Table 5 groups tasks by available interfaces. Table 6 gives mean steps per attempt, rounded to whole steps.',
  parts: {
    device: { name: 'Device / system', group: 'Task type' },
    singleApp: { name: 'Single-app GUI', group: 'Task type' },
    toolAssisted: { name: 'Tool-assisted workflow', group: 'Task type' },
    crossApp: { name: 'Cross-app workflow', group: 'Task type' },
    guiCliAlternative: { name: 'GUI or CLI alternative', group: 'Interface availability' },
    guiOptionalCli: { name: 'GUI-primary + optional CLI', group: 'Interface availability' },
  },
  stats: {
    stepsOverall: { name: 'Mean steps per attempt', unit: 'count', better: 'lower' },
    stepsDevice: { name: 'Mean steps per device or system attempt', unit: 'count', better: 'lower' },
    stepsSingleApp: { name: 'Mean steps per single-app attempt', unit: 'count', better: 'lower' },
    stepsToolAssisted: { name: 'Mean steps per tool-assisted attempt', unit: 'count', better: 'lower' },
    stepsCrossApp: { name: 'Mean steps per cross-app attempt', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(URL);
    function read(anchor: string, hash: string, header: string) {
      const [head, ...rows] = grid(paperTables(verifiedFigure(html, anchor, hash))[0]);
      if (head.join('|') !== header || rows.length !== 4 || rows.some(r => r.length !== head.length))
        throw new Error('Review PhoneHarness table ' + anchor);
      return rows;
    }
    const tasks = '|Device / system|Single-app GUI|Tool-assisted workflow|Cross-app workflow';
    const overall = read('S6.T4', '5cac9eb4ce2df605928e1dbbdbf733691564f80db24df9a913e7b781d6dc8491',
      'Type|Agent|Overall' + tasks);
    const availability = read('S6.T5', '2b857e2e8ab8e9c2d019b5c35fb8ac84c388aed379c69561f7f3a2bedd33f76c',
      'Setting|Agent|GUI or CLI alternative|GUI-primary + optional CLI');
    const steps = read('S6.T6', '31e992bc79fefc9f1b9230c0a366f034fda8dd6969080dadde1f56b0b05aa10c',
      'Type|Agent|Overall Steps' + tasks);
    return checked(overall.map(([type, label, ...rates], i) => {
      // Two different agents have the same overall pass rate.
      if (steps[i][0] !== type || steps[i][1] !== label || availability[i][1] !== label
        || availability[i][0] !== (type === 'Harness' ? 'Harness' : 'Standalone'))
        throw new Error('Mismatched PhoneHarness agents');
      const harness = type === 'Harness' ? label.replace(' (Ours)', '') : undefined;
      const [score, device, singleApp, toolAssisted, crossApp] = rates.map(percent);
      const [guiCliAlternative, guiOptionalCli] = availability[i].slice(2).map(percent);
      const [stepsOverall, stepsDevice, stepsSingleApp, stepsToolAssisted, stepsCrossApp] = steps[i].slice(2).map(numberCell);
      return {
        model: harness ? harness + ' (backbone unspecified)' : label, harness, score,
        metrics: { device, singleApp, toolAssisted, crossApp, guiCliAlternative, guiOptionalCli,
          stepsOverall, stepsDevice, stepsSingleApp, stepsToolAssisted, stepsCrossApp },
      };
    }), 4);
  },
};
export default board;
