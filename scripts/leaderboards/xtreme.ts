// XTREME: avgAllScoreString is the board’s published whole-suite score.
// Four task-family averages remain metrics. The importer reads scalar literals without executing the application.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const FEED = "https://web.archive.org/web/20230525093242id_/https://sites.research.google/xtreme/app.js";
const board: Leaderboard = {
  benchmark: "xtreme",
  parts: {
    sentenceClassification: { name: 'Sentence classification', group: 'Task type' },
    structuredPrediction: { name: 'Structured prediction', group: 'Task type' },
    questionAnswering: { name: 'Question answering', group: 'Task type' },
    sentenceRetrieval: { name: 'Sentence retrieval', group: 'Task type' },
  },
  url: "https://web.archive.org/web/20261009094815/https://sites.research.google/xtreme/",
  feed: FEED,
  terms: "Public maker-published results. Robots rules checked on 2026-11-08. Scores remain credited to the source.",
  
  async fetch() {
    // The same bundle contains the XTREME-R fallback table. Only the home
    // component binds this submissions array to the original XTREME board.
    const body = await fetchText(FEED);
    const scope = body.match(/\$common\$submissions = \{submissions:\[([\s\S]*?)\]\};/)?.[1];
    if (!scope || !body.includes('.data(module$exports$google3$nlp$mljam$xtremeui$app$common$submissions.submissions)')) {
      throw new Error('Missing original XTREME submissions');
    }
    const out: LeaderboardRow[] = [];
    const groups = ['sentenceClassification', 'structuredPrediction', 'questionAnswering', 'sentenceRetrieval'];
    const entries = scope.split('{participant:"').slice(1);
    if (entries.length !== 27) throw new Error('Changed XTREME release');
    for (const entry of entries) {
      const submitter = entry.split('"')[0];
      const get = (field: string) => {
        const m = entry.match(new RegExp('\\b' + field + ':"([^"\\\\]*)"'));
        if (!m) throw new Error('Missing XTREME field ' + field);
        return m[1];
      };
      const model = get('modelName');
      if (!model && submitter === 'Human') continue;
      const fields = ['avgAll', 'avgSpc', 'avgSp', 'avgQa', 'avgSr'].map(field => get(field + 'ScoreString'));
      // These two submissions lack complete task-family scores.
      if (model === 'RemBERT' && fields[4] === 'NA' ||
          model === 'mT5' && fields[2] === 'NA' && fields[4] === 'NA') continue;
      if (!model || !submitter || !fields.every(v => /^\d+(\.\d+)?$/.test(v) && Number(v) <= 100)) {
        throw new Error('Invalid XTREME submission');
      }
      const link = get('referenceLink');
      const metrics = Object.fromEntries(groups.map((group, i) => [group, Number(fields[i + 1])]));
      out.push({ model, score: Number(fields[0]), metrics, submitter, link: link.startsWith('https://') ? link : undefined });
    }
    if (out.length !== 24 || new Set(out.map(r => r.model)).size !== 24) throw new Error('Incomplete XTREME table');
    return out;
  },
};

// The shared resolver otherwise guesses the newest snapshot for an undated family name.
// Preserve these board labels as unlisted entries until the source identifies a snapshot.
const readRows = board.fetch;
board.fetch = async () => (await readRows()).map(r => {
  const name = r.model.replace(/^[\w.-]+\//, '').replace(/[ _]/g, '-');
  const ambiguous = /^(?:gpt-4o|gpt-4|gpt-4-turbo|gpt-3[.-]5-turbo|claude-3[.-]5-sonnet|claude-sonnet-3[.-]5|deepseek-v3|deepseek-r1|gemini-(?:1[.-]5|2[.-]0|2[.-]5)-(?:pro|flash)(?:-preview|-exp|-thinking|-thinking-exp)?)$/i.test(name);
  return ambiguous ? {...r, model: `${r.model} (snapshot unspecified)`} : r;
});

export default board;
