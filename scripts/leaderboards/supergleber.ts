// SuperGLEBer (University of Wurzburg): German NLU v1 leaderboard from results_new.json.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardModelSnapshot } from '../lib/boards/lb-w2-news-snapshot.ts';

const URL = 'https://lsx-uniwue.github.io/SuperGLEBer-site/leaderboard_v1';
const FEED = 'https://lsx-uniwue.github.io/SuperGLEBer-site/results_new.json';

type RawRow = Record<string, string | number | undefined>;

const KEY_TOXIC = ['toxic_comments', 'offensive_lang'];
const KEY_SENTIMENT = ['db_aspect', 'hotel_aspect', 'polarity'];
const KEY_MATCHING = ['query_ad', 'quest_ans', 'pawsx'];
const KEY_WSD = ['webcage', 'verbal_idioms'];
const KEY_REST_CLASS = ['engaging_comments', 'factclaiming_comments', 'news_class', 'nli', 'argument_mining', 'massive_intents', 'topic_relevance'];
const KEY_NER = ['ner_news', 'ner_europarl', 'ner_biofid', 'ner_wiki_news', 'ner_legal'];
const KEY_REST_SEQ = ['up_pos', 'up_dep', 'massive_seq', 'germeval_opinions'];
const KEY_QA = ['mlqa', 'germanquad'];

function meanOf(row: RawRow, keys: string[]): number {
  const vals = keys.map((k) => Number.parseFloat(String(row[k] ?? ''))).filter((v) => Number.isFinite(v));
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
}

const round3 = (v: number) => Math.round(v * 1000) / 1000;

function parseParamsBillions(raw: string | number | undefined): number | undefined {
  if (raw == null) return undefined;
  const digits = String(raw).replace(/\./g, '').replace(/,/g, '').trim();
  const n = Number(digits);
  return Number.isFinite(n) && n > 0 ? n / 1e9 : undefined;
}

const board: Leaderboard = {
  benchmark: 'supergleber',
  url: URL,
  feed: FEED,
  terms: 'University of Wurzburg publishes this open-source leaderboard JSON on GitHub Pages with no robots.txt restrictions. The repository license applies.',
  parts: {
    classification: { name: 'Classification', unit: '%' },
    sequenceTagging: { name: 'Sequence tagging', unit: '%' },
    similarity: { name: 'Similarity', unit: '%' },
    qa: { name: 'Question answering', unit: '%' },
  },

  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<RawRow[]>(FEED);
    const rows: LeaderboardRow[] = [];
    for (const row of data) {
      const rawModel = String(row.model ?? '').trim();
      if (!rawModel) continue;

      const avgToxic = round3(meanOf(row, KEY_TOXIC));
      const avgSentiment = round3(meanOf(row, KEY_SENTIMENT));
      const avgMatching = round3(meanOf(row, KEY_MATCHING));
      const avgWsd = round3(meanOf(row, KEY_WSD));
      const restClass = KEY_REST_CLASS.map((k) => Number.parseFloat(String(row[k] ?? ''))).filter((v) => Number.isFinite(v));
      const clasVals = [avgToxic, avgSentiment, avgMatching, avgWsd, ...restClass];
      const avgClas = round3(clasVals.reduce((a, b) => a + b, 0) / clasVals.length);

      const avgNer = round3(meanOf(row, KEY_NER));
      const restSeq = KEY_REST_SEQ.map((k) => Number.parseFloat(String(row[k] ?? ''))).filter((v) => Number.isFinite(v));
      const seqVals = [avgNer, ...restSeq];
      const avgSeq = round3(seqVals.reduce((a, b) => a + b, 0) / seqVals.length);

      const avgQa = round3(meanOf(row, KEY_QA));
      const similarity = Number.parseFloat(String(row.similarity_pawsx ?? ''));
      if (!Number.isFinite(similarity)) continue;

      const overall = round3((avgClas + avgSeq + avgQa + similarity) / 4);
      const setting = String(row.setting ?? '').trim() || undefined;
      const submitter = String(row.team ?? '').trim() || undefined;
      const params = parseParamsBillions(row.num_params);

      rows.push({
        model: guardModelSnapshot(rawModel),
        score: overall * 100,
        ...(setting ? { setting } : {}),
        ...(submitter ? { submitter } : {}),
        ...(params !== undefined ? { params } : {}),
        metrics: {
          classification: avgClas * 100,
          sequenceTagging: avgSeq * 100,
          similarity: similarity * 100,
          qa: avgQa * 100,
        },
      });
    }
    return rows;
  },
};

export default board;
