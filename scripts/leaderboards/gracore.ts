import type { Leaderboard, BoardPart } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { guardSnapshot } from '../lib/boards/pb2-ax11-tables.ts';
import { verifiedFigure } from '../lib/boards/verified-ltx-result.ts';

// Table 4 prints the total for the 11 understanding tasks in Table 3 and
// the 8 reasoning tasks in Table 4. Never replace it with a sum of rounded cells.
const understanding = {
  NN: 'Node Number', AD: 'Average Degree', CT: 'Connectivity Test',
  MS: 'Matrix Similarity', TR: 'Tree Recognition', BR: 'Bipartite Recognition',
  BFS: 'Breadth First Search', NQ: 'Neighborhood Query', RQ: 'Relationship Query',
  RN: 'Relation Number', SE: 'Subgraph Extraction',
};
const reasoning = {
  SP: 'Shortest Path', MF: 'Maximum Flow', EP: 'Eulerian Path', HC: 'Hamiltonian Cycle',
  TSP: 'Traveling Salesman Problem', GC: 'Graph Coloring', NC: 'Node Classification', LP: 'Link Prediction',
};
const parts: Record<string, BoardPart> = {};
for (const [group, tasks] of Object.entries({ Understanding: understanding, Reasoning: reasoning })) {
  for (const [key, name] of Object.entries(tasks)) {
    parts[key] = {name, group: group + ' standardized scores', unit:'score'};
    parts[key + 'Acc'] = {name: name + ' accuracy', group: group + ' accuracies', unit:'%'};
  }
}

function readTable(html: string, anchor: string, digest: string, columns: string[]) {
  const tables = flatPaperTables(verifiedFigure(html, anchor, digest));
  if (tables.length !== 1) throw new Error('Expected a single GraCoRe result table');
  const rows = grid(tables[0]);
  if (rows.at(-13)?.join('|') !== ['Model', ...columns].join('|')) throw new Error('Changed columns in ' + anchor);
  const result = new Map<string, string[]>();
  for (const [model, ...cells] of rows.slice(-12)) {
    if (!model || result.has(model) || cells.length !== columns.length) throw new Error('Invalid GraCoRe row in ' + anchor);
    result.set(model, cells);
  }
  return (key: string) => {
    const cells = result.get(key);
    if (!cells) throw new Error('Model missing from ' + anchor + ' ' + key);
    return cells;
  };
}
const models = ['OpenAI o1','GPT-4o','GPT-4','GPT-3.5','Llama3.1-ins-8b','Llama3-ins-8b','Qwen2-7b-ins','Llama2-7b-chat','Vicuna-v1.5-16k','Chatglm3-6b','Chatglm2-32k-7b','Vicuna-v1.5-7b'];
const board: Leaderboard = {
  benchmark: 'gracore',
  url: 'https://arxiv.org/abs/2407.02936',
  feed: 'https://arxiv.org/html/2407.02936',
  static: 'paper',
  terms: 'GraCoRe Tables 3, 4 and 7–9 of arXiv:2407.02936 supply the results and versions. The paper lists the arXiv perpetual non-exclusive license.',
  headline: 'Total Score covers all 19 graph tasks. GraCoRe standardizes each task against the evaluated models. The authors also report raw accuracy for each task.',
  parts,
  stats: { averageZ: {name: 'Average z', unit: 'score', better: 'higher'} },
  async fetch() {
    const html = await paperHtml(board.feed);
    const u = Object.keys(understanding), r = Object.keys(reasoning);
    const t3 = readTable(html, 'S3.T3', '91237423739b1eec0cd2e7cdced44b12c1434c7ec5b7d32fd9dced09930663a9', u);
    const t4 = readTable(html, 'S3.T4', '20c25d48fb9fffe8f6ad3b7e813e6ca1527aeb36584587ffe314dda7367c35c5', [...r, 'Average z', 'Total Score']);
    const version = readTable(html, 'A4.T7', 'fa0487706415bd3606bacb3ee4ee55f6c139200c295dd52986714bee59e28d3a', ['Version','Model Link']);
    const t8 = readTable(html, 'A4.T8', '5091ca9d0caf2d8e5b9009000a4d40f26eb2c342f83ec04ffa922ac4b33f8d23', u.map(k=>k+'(ACC)'));
    const t9 = readTable(html, 'A4.T9', 'cbc2d4747c8fad565acd1632b5dc51fc18862bb5b94eecacdea6ef853b291e05', r.map(k=>k+'(ACC)'));
    return models.map(name => {
      const model = guardSnapshot(version(name)[0]);
      const label = name === 'OpenAI o1' ? 'o1-mini' : name;
      const taskScores = [...t3(name), ...t4(name).slice(0,8)];
      const raw = [...t8(label), ...t9(label)];
      const metrics: Record<string,number> = {averageZ: numberCell(t4(name)[8])};
      for (const [j, key] of [...u,...r].entries()) {
        metrics[key] = numberCell(taskScores[j]);
        // Tables 8 and 9 give fractions to at most three decimals.
        metrics[key + 'Acc'] = Number((100 * numberCell(raw[j])).toFixed(1));
      }
      return {model, score: numberCell(t4(name)[9]), metrics};
    });
  },
};
export default board;
