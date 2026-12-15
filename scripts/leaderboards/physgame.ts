import type { Leaderboard } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import { day, distinct, value } from '../lib/boards/w50-project-tables.ts';

const feed = 'https://physgame.github.io/';
const groups = ['Mechanics', 'Kinematics', 'Optics', 'Material'];
const labels = ['Grav.', 'Elast.', 'Fric.', 'Velo.', 'Acc.', 'Refl.', 'Refr.', 'Abs.', 'Col.', 'Rig.', 'Sha.', 'Gest.'];
const keys = labels.map(label => label.slice(0, -1).toLowerCase());
const header = ['#', 'Model', 'LLM Params', 'Date', 'AVG (%)', ...groups.map(g => g + ' (%)')];
const board: Leaderboard = {
  benchmark: 'physgame',
  url: feed + '#leaderboard',
  feed,
  terms: 'The PhysGame authors publish model scores on their public project page, which credits CC BY-SA 4.0.',
  headline: 'AVG is the published accuracy in percent across PhysGame’s 880 videos and 12 physical principles.',
  aliases: { 'GPT-4o-0806': 'gpt-4o-aug-2024', 'GPT-4o-mini-0718': 'gpt-4o-mini' },
  parts: Object.fromEntries(keys.map((k, i) => [k, { name: labels[i], group: groups[i < 3 ? 0 : i < 5 ? 1 : i < 8 ? 2 : 3] }])),
  async fetch() {
    const html = (await fetchText(feed)).replace(/<!--[\s\S]*?-->/g, '');
    const blocks = [...html.matchAll(/<table\b[^>]*\bid="results"[^>]*>[\s\S]*?<\/table>/gi)];
    if (!html.includes('2412.01800') || !html.includes('PhysGame comprises 880 videos') || blocks.length !== 1) {
      throw new Error('PhysGame edition changed');
    }
    const [top, sub, ...rows] = tables(blocks[0][0])[0];
    if (top.map(c => c.text).join('|') !== header.join('|') ||
        top.slice(5).map(c => c.attrs.colspan).join() !== '3,2,3,4' ||
        sub.map(c => c.text).join('|') !== labels.join('|') || rows.length < 18) throw new Error('PhysGame table changed');
    return distinct(rows.map(row => {
      if (row.length !== 17) throw new Error('Incomplete PhysGame row');
      // Some affiliation paragraphs are inside the anchor, others follow it.
      const model = text(row[1].html.replace(/<p\b[^>]*>[\s\S]*?<\/p>/gi, '').match(/<a\b[^>]*>([\s\S]*?)<\/a>/i)?.[1] ?? '');
      const org = text(row[1].html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? '');
      const size = row[2].text;
      if (!model || !org || !/^(?:-|\d+(?:\.\d+)?B)$/.test(size)) throw new Error('PhysGame model details changed');
      return {
        model, agentOrg: org === 'Ours' ? 'PhysGame' : org,
        params: size === '-' ? undefined : Number(size.slice(0, -1)), date: day(row[3].text),
        score: value(row[4].text), metrics: Object.fromEntries(keys.map((k, i) => [k, value(row[5 + i].text)])),
      };
    }));
  },
};
export default board;
