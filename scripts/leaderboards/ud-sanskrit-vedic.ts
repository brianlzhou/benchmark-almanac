import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { siteTable, value, fields, checked } from '../lib/boards/project-site-tables.ts';
import { udpipe, udStats } from '../lib/boards/project-site-ud.ts';
import { text } from '../lib/html.ts';

const feed = 'https://ufal.mff.cuni.cz/udpipe/2/models';

const stanza = 'https://stanfordnlp.github.io/stanza/performance.html';
const board: Leaderboard = {
  benchmark: 'ud-sanskrit-vedic', url: 'https://ufal.mff.cuni.cz/udpipe/2/models#sanskrit-vedic-ud-2.12-230717', feed, host: 'UDPipe',
  terms: 'ÚFAL publishes the test results and model licenses on its public UDPipe 2 Models page.',
  headline: 'Both teams report labeled attachment F1 on the UD 2.12 Sanskrit Vedic test set. UDPipe also reports results with supplied word boundaries.',
  sources: { stanza: {
    name: 'Stanford Stanza', url: stanza, feed: stanza,
    terms: 'Stanford publishes these scores on the public Stanza Model Performance page.',
  } },
  stats: {
    ...udStats,
    tokenization: { name: 'Tokenization', unit: '%', better: 'higher' },
    clas: { name: 'Content-word labeled attachment score', unit: '%', better: 'higher' },
  },
  async fetch() {
    const rows = udpipe(await fetchText(feed), 'sanskrit-vedic-ud-2.12-230717');
    const other = await fetchText(stanza);
    if (!text(other).includes('trained and tested with the Universal Dependencies v2.12 treebanks'))
      throw new Error('Check Stanza test edition');
    // Stanford omits optional closing tags throughout this table.
    const table = other.match(/<table\b[^>]*id="conll18-results"[\s\S]*?<\/table>/)?.[0];
    if (!table) throw new Error('Missing Stanza performance table');
    const markup = table.includes('</tr>') ? table : table
      .replace(/<t([hd])\b([^>]*)>([\s\S]*?)(?=<t[hd]\b|<tr\b|<tbody|<\/table>)/g, '<t$1$2>$3</t$1>')
      .replace(/<tr\b([^>]*)>([\s\S]*?)(?=<tr\b|<tbody|<\/table>)/g, '<tr$1>$2</tr>');
    const matches = siteTable(markup, 'Language|Treebank|lcode|Default|Tokens|Sentences|Words|UPOS|XPOS|UFeats|AllTags|Lemmas|UAS|LAS|CLAS|MLAS|BLEX')
      .filter((r) => r[0].text === 'Sanskrit' && r[1].text === 'Vedic' && r[2].text === 'sa');
    if (matches.length !== 1) throw new Error('Expected one Stanza Sanskrit Vedic result');
    const r = matches[0];
    rows.push({
      model: 'Stanza', source: 'stanza', link: stanza, setting: 'Raw text', score: value(r[13].text),
      metrics: fields(['tokenization', 'sents', 'words', 'upos', 'xpos', 'ufeats', 'allTags', 'lemma', 'uas', 'clas', 'mlas', 'blex'],
        [...r.slice(4, 13), ...r.slice(14)]),
    });
    return checked(rows, 0, 100);
  },
};
export default board;
