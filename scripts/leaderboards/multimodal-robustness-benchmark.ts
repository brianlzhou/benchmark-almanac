import type { Leaderboard } from './types.ts';
import { headlineRows, fetchFlagshipPaper, paperModel } from '../lib/boards/flagship-paper.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
const FEED = 'https://arxiv.org/html/2406.10638';
const rename = (name: string) => name === 'GPT4o (snapshot unspecified)' ? 'GPT-4o (snapshot unspecified)' : name === 'Claude3.5-Sonnet-0620' ? 'Claude-3.5-Sonnet-20240620' : name;
const board: Leaderboard = {
  benchmark: 'multimodal-robustness-benchmark', url: 'https://arxiv.org/abs/2406.10638', feed: FEED, static: 'paper',
  headline: 'Average robust accuracy',
  terms: 'The authors publish this paper publicly. ArXiv robots rules allow HTML access. Attribution remains with the authors.',
  async fetch() {
    const html = await fetchFlagshipPaper(FEED);
    const rows = headlineRows(html, { header: /Method\|Char\/Num[\s\S]*Avg\. RA/, score: 13,
      stop: /^Method\|.*Avg\. MR/, min: 15,
      rename,
      metrics: Object.fromEntries(['character','presence','color','number','shape','posture','position','abstract','concrete','expert','action','relation'].map((k,i)=>[k,i+1])) });
    // Only the RA block classifies these runs. A second block repeats the groups for MR.
    const table = paperTables(html).map(grid).find(t => /^Method\|Char\/Num\|.*Avg\. RA/.test(t[0]?.join('|')));
    if (!table) throw new Error('Missing MMVU robust accuracy table');
    let open: boolean | undefined;
    const access = new Map<string, boolean>();
    for (const r of table.slice(1)) {
      if (r[0] === 'Method') break;
      if (r[0] === 'Random') continue;
      if (r[0] === 'Open-source Models' || r[0] === 'Closed-source Models') {
        if (!r.every(c => c === r[0])) throw new Error('Invalid MMVU model group');
        open = r[0] === 'Open-source Models';
        continue;
      }
      const label = rename(paperModel(r[0]));
      if (open === undefined || access.has(label) || !r[13]) throw new Error('Unexpected MMVU row ' + label);
      access.set(label, open);
    }
    if (access.size !== rows.length || rows.some(r => !access.has(r.model))) throw new Error('MMVU model group mismatch');
    return rows.map(r => ({ ...r, open: access.get(r.model)! }));
  },
  parts: Object.fromEntries(['Character','Presence','Color','Number','Shape','Posture','Position','Abstract','Concrete','Expert','Action','Relation'].map(name=>[name.toLowerCase(),{name,unit:'%' as const}])),
};
export default board;
