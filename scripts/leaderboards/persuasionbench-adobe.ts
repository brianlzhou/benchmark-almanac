// The authors identify the model versions or settings outside the score grid.
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'persuasionbench-adobe',
  paper: '2410.02653',
  terms: 'Results from Table 3 of arXiv:2410.02653. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 3 reports PersuasionArena’s average Elo across twelve generation tasks. The oracle judges pairwise comparisons. Table 2 measures simulation accuracy separately. The natural high- and low-engagement posts serve as references.',
  parts: {
    key: { name: 'Key', unit: 'elo', better: 'higher', group: 'Content simulation' },
    web: { name: 'Web', unit: 'elo', better: 'higher', group: 'Content simulation' },
    img: { name: 'Img', unit: 'elo', better: 'higher', group: 'Content simulation' },
    ref: { name: 'Ref', unit: 'elo', better: 'higher', group: 'Generative transsuasion' },
    parap: { name: 'Parap', unit: 'elo', better: 'higher', group: 'Generative transsuasion' },
    fFRef: { name: 'FFRef', unit: 'elo', better: 'higher', group: 'Generative transsuasion' },
    fFpara: { name: 'FFpara', unit: 'elo', better: 'higher', group: 'Generative transsuasion' },
    addImg: { name: 'AddImg', unit: 'elo', better: 'higher', group: 'Generative transsuasion' },
    visOnly: { name: 'VisOnly', unit: 'elo', better: 'higher', group: 'Generative transsuasion' },
    textOnly: { name: 'TextOnly', unit: 'elo', better: 'higher', group: 'Generative transsuasion' },
    hilight: { name: 'Hilight', unit: 'elo', better: 'higher', group: 'Generative transsuasion' },
    tC: { name: 'TC', unit: 'elo', better: 'higher', group: 'Generative transsuasion' },
  },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: '3a04744b9c1c3f7b33a2',
      rows: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
      model: 0,
      score: 14,
      figureDigest: '9058e4cdcbaca06336c5',
      names: {
        '3': 'PersuasionBench (13B)',
        '4': 'PersuasionBench (13B)',
        '5': 'PersuasionBench Instruct (13B)',
        '6': 'PersuasionBench Instruct (13B)',
        '7': 'PersuasionBench CS+BS (13B)',
        '8': 'PersuasionBench (7B)',
        '10': 'LLaMA3-70B (variant unspecified)',
        '11': 'GPT-3.5 (snapshot unspecified)',
        '12': 'GPT-4o (snapshot unspecified)',
        '13': 'GPT-4 (snapshot unspecified)',
        '14': 'GPT-4 (snapshot unspecified)',
      },
      setting: 1,
      parameterCounts: { '3': 13, '4': 13, '5': 13, '6': 13, '7': 13, '8': 7, '9': 13, '10': 70 },
      metrics: {
        key: 2,
        web: 3,
        img: 4,
        ref: 5,
        parap: 6,
        fFRef: 7,
        fFpara: 8,
        addImg: 9,
        visOnly: 10,
        textOnly: 11,
        hilight: 12,
        tC: 13,
      },
    },
  ],
};
const board = publishedArxiv(config);
const sections: Record<string, string> = {
  'S4.p2.1': '1b7678b0a934214b5e63',
  'S4.I2.i2.p1.1': 'cab2ea4801200218ddf6',
  'S5.p1.1': 'ec6692e73739d16ccbbe',
};
board.fetch = async () => {
  const html = await paperHtml(board.feed);
  const found = new Set<string>();
  for (const match of html.matchAll(/<(p|figure)\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/\1>/gi)) {
    const id = match[2];
    if (!Object.hasOwn(sections, id)) continue;
    if (found.has(id) || createHash('sha256').update(match[0]).digest('hex').slice(0, 20) !== sections[id]) {
      throw new Error('Model description changed or repeated: ' + id);
    }
    found.add(id);
  }
  if (found.size !== Object.keys(sections).length) throw new Error('Model description absent');
  return publishedRows(html, config.blocks);
};
export default board;
