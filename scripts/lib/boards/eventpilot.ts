import { createHash } from 'node:crypto';
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { jsLiteral, tables, text } from '../html.ts';

export const eventPilotFeed = 'https://eventpilot-drive.github.io/';
const familyKeys = ['motion2d', 'state3d', 'interaction', 'traffic', 'planning', 'hardToSee'];
type Entry = {
  id: string; name: string; input: string; group: string; clean: number; realAdv: number; degraded: number;
  testAvg: number; families: number[]; note?: string;
};

function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('EventPilot: review ' + what);
}

// Match the rendered row to its six-family breakdown by both name and input.
export function eventPilotResult(cells: string[], r: Entry | undefined): LeaderboardRow {
  const [model, setting, ...values] = cells;
  check(r && r.name === model && r.id && model && r.input === setting && ['Events', 'RGB', 'RGB + Events'].includes(setting) &&
    ['general', 'driving', 'event', 'ours'].includes(r.group), 'model and inputs');
  const printed = [r.clean, r.realAdv, r.degraded, r.testAvg];
  check(Array.isArray(r.families) && r.families.length === familyKeys.length &&
    [...printed, ...r.families].every(x => Number.isFinite(x) && x >= 0 && x <= 100 && Number(x.toFixed(1)) === x) &&
    values.length === 4 && printed.every((x, i) => x.toFixed(1) === values[i]), model + ' results');
  // Test Avg. is a separate published value. The six displayed families are independently rounded.
  check(Math.abs(r.families.reduce((sum, x) => sum + x, 0) - 6 * r.testAvg) <= 0.600001, model + ' test average');
  const families = Object.fromEntries(familyKeys.map((key, i) => [key, r.families[i]]));
  return { model, setting, score: r.testAvg, metrics: { clean: r.clean, realAdv: r.realAdv, degraded: r.degraded, ...families } };
}

// Read only the two same-origin files linked by the published leaderboard.
// The second file also contains planning errors and latency. Neither belongs to the test average.
export async function eventPilotRows(read: (url: string) => Promise<string>): Promise<LeaderboardRow[]> {
  const html = await read(eventPilotFeed);
  const sections = html.match(/<section\b[^>]*\sid="leaderboard"[^>]*>[\s\S]*?<\/section>/gi) ?? [];
  check(sections.length === 1 && html.includes('<title>EventPilot: Event Cameras for Dynamic Driving Reasoning and Planning</title>'), 'page');
  const section = sections[0], scope = text(section);
  const grids = tables(section);
  const count = /Accuracy \(%\) across (\d+) evaluated models on the matched Evaluation Set \(Clean, Real Adverse, Degraded\) and the six-family balanced Test Set\./.exec(scope);
  check(count && Number(count[1]) >= 21 && scope.includes('All ' + count[1] + ' Models') &&
    scope.includes('Imaging Robustness 6-Family Breakdown') && grids.length === 1 && grids[0].length === Number(count[1]) + 1 &&
    grids[0][0].map(c => c.text).join('|') === 'Method|Inputs|Clean|Real Adverse|Degraded ↓|Test Avg.', 'scope');
  const links = [...section.matchAll(/\scomponent-url="\/(assets-astro\/Leaderboard\.[\w-]+\.js)"/g)];
  check(links.length === 1, 'component link');
  const component = await read(eventPilotFeed + links[0][1]);
  const sources = [...component.matchAll(/import\{L as \w+\}from"\.\/(leaderboard\.[\w-]+\.js)"/g)];
  check(sources.length === 1 &&
    component.includes('["2D Motion","3D State","Ego & Int.","Traffic","Planning","Hard-to-See"]') &&
    component.includes('["clean","realAdv","degraded","testAvg","f0","f1","f2","f3","f4","f5"]'), 'family order');
  const file = await read(eventPilotFeed + 'assets-astro/' + sources[0][1]);
  const start = /^const (\w+)=\[\{id:/.exec(file);
  check(start && file.includes('export{' + start[1] + ' as L,') && file.split('testAvg:').length === grids[0].length, 'data export');
  // The minifier writes true as !0 and decimal fractions below one without the leading zero.
  const json = file.replace(/:!0(?=[,}])/g, ':true').replace(/(?<=[,[:])\.(?=\d)/g, '0.');
  const data = jsLiteral<Entry[]>(json, json.indexOf('['));
  const entries = new Map(data.map(r => [r.name, r]));
  check(entries.size === data.length && entries.size === grids[0].length - 1 && new Set(data.map(r => r.id)).size === data.length, 'participants');
  const results = grids[0].slice(1).map(row => {
    const cells = row.map(c => c.text);
    const result = eventPilotResult(cells, entries.get(cells[0]));
    entries.delete(cells[0]);
    return result;
  });
  // The reviewed comparison has 21 configurations. Additional configurations need a coverage check.
  check(createHash('sha256').update(JSON.stringify(data)).digest('hex') === '70ce562425ac40620a65c53a00727abc7b91c18e8a3e1796946ca21742648774', 'published results');
  return results;
}
